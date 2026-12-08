import { randomUUID } from "node:crypto";
import type { AdminLoginResponse, RefreshTokenResponse } from "@faqchatbot/contracts";
import type { PlatformEnvironment } from "@faqchatbot/config";
import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
// NestJS resolves this constructor-injected class via emitDecoratorMetadata,
// which needs a real (non `import type`) reference.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { JwtService } from "@nestjs/jwt";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { Redis } from "ioredis";
import { hashPassword, verifyPassword } from "../../auth/password.js";
import type { Database } from "../../db/client.js";
import { createAuditLogsRepository } from "../../db/repositories/audit-logs.repository.js";
import { createRolePermissionsRepository } from "../../db/repositories/role-permissions.repository.js";
import { createUserRolesRepository } from "../../db/repositories/user-roles.repository.js";
import { createUsersRepository } from "../../db/repositories/users.repository.js";
import type { AccessTokenClaims } from "./access-token-claims.js";
import { DATABASE, ENV, REDIS } from "../core/core.module.js";
import { RateLimitExceededException } from "../rate-limit/rate-limit-exceeded.exception.js";
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { RateLimiterService } from "../rate-limit/rate-limiter.service.js";

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
const REFRESH_TOKEN_TTL_SECONDS = 30 * 24 * 60 * 60;

// Counted per attempt (not only failures) so a guessing run is capped no matter the outcome.
const LOGIN_LIMITS = {
  email: { limit: 5, windowSeconds: 15 * 60 },
  ip: { limit: 20, windowSeconds: 15 * 60 },
  refreshIp: { limit: 60, windowSeconds: 15 * 60 }
} as const;

// Verified against when the email is unknown, so both paths cost one argon2 run and timing reveals nothing.
let dummyHash: Promise<string> | undefined;
const getDummyHash = () => (dummyHash ??= hashPassword(randomUUID()));

type RefreshTokenClaims = {
  sub: string;
  tenantId: string;
  scope: "admin_refresh";
  jti?: string;
};

// Each refresh token is single-use: its jti lives in Redis until it is rotated, revoked or expires.
const refreshKey = (jti: string) => `auth:refresh:${jti}`;
const userRefreshSetKey = (userId: string) => `auth:refresh-user:${userId}`;

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(ENV) private readonly env: PlatformEnvironment,
    private readonly jwtService: JwtService,
    private readonly limiter: RateLimiterService,
    @Inject(REDIS) private readonly redis: Redis,
  ) {}

  async login(email: string, password: string, clientIp: string): Promise<AdminLoginResponse> {
    await this.throttle("login_email", email.trim().toLowerCase(), LOGIN_LIMITS.email);
    await this.throttle("login_ip", clientIp, LOGIN_LIMITS.ip);

    const users = createUsersRepository(this.db);
    const user = await users.findByEmail(email);
    const passwordMatches = await verifyPassword(user?.passwordHash ?? (await getDummyHash()), password);

    if (!user || user.status !== "active" || !passwordMatches) {
      await createAuditLogsRepository(this.db).create({
        tenantId: user?.tenantId ?? null,
        actorUserId: null,
        action: "auth.login_failed",
        targetType: "user",
        targetId: user?.id ?? "unknown",
        metadata: { ip: clientIp }
      });
      throw new UnauthorizedException("Invalid email or password");
    }

    const { roleSlugs, permissionSlugs } = await this.resolveGrants(user.id);

    const auditLogs = createAuditLogsRepository(this.db);
    await auditLogs.create({
      tenantId: user.tenantId,
      actorUserId: user.id,
      action: "auth.login",
      targetType: "user",
      targetId: user.id
    });

    return {
      accessToken: this.signAccessToken(user.id, user.tenantId, roleSlugs, permissionSlugs),
      refreshToken: await this.issueRefreshToken(user.id, user.tenantId),
      expiresInSeconds: ACCESS_TOKEN_TTL_SECONDS,
      user: { id: user.id, email: user.email, tenantId: user.tenantId, roles: roleSlugs }
    };
  }

  async refresh(refreshToken: string, clientIp: string): Promise<RefreshTokenResponse> {
    await this.throttle("refresh_ip", clientIp, LOGIN_LIMITS.refreshIp);
    const claims = await this.verifyRefreshToken(refreshToken);

    // A token that verifies but is no longer stored was already rotated: treat it as stolen.
    const consumed = claims.jti ? await this.redis.del(refreshKey(claims.jti)) : 0;
    if (consumed === 0) {
      await this.revokeAllRefreshTokens(claims.sub);
      throw new UnauthorizedException("Refresh token has been revoked");
    }
    await this.redis.srem(userRefreshSetKey(claims.sub), claims.jti ?? "");

    const users = createUsersRepository(this.db);
    const user = await users.findById(claims.sub);

    if (!user || user.status !== "active") {
      throw new UnauthorizedException("User is no longer active");
    }

    const { roleSlugs, permissionSlugs } = await this.resolveGrants(user.id);

    return {
      accessToken: this.signAccessToken(user.id, user.tenantId, roleSlugs, permissionSlugs),
      refreshToken: await this.issueRefreshToken(user.id, user.tenantId),
      expiresInSeconds: ACCESS_TOKEN_TTL_SECONDS
    };
  }

  async logout(refreshToken: string): Promise<void> {
    const claims = await this.verifyRefreshToken(refreshToken).catch(() => null);
    if (claims?.jti) {
      await this.redis.del(refreshKey(claims.jti));
      await this.redis.srem(userRefreshSetKey(claims.sub), claims.jti);
    }
  }

  async revokeAllRefreshTokens(userId: string): Promise<void> {
    const jtis = await this.redis.smembers(userRefreshSetKey(userId));
    if (jtis.length > 0) {
      await this.redis.del(...jtis.map(refreshKey));
    }
    await this.redis.del(userRefreshSetKey(userId));
  }

  private async throttle(scope: string, key: string, policy: { limit: number; windowSeconds: number }) {
    const result = await this.limiter.consume(`ratelimit:${scope}:${key}`, policy.limit, policy.windowSeconds);
    if (!result.allowed) {
      throw new RateLimitExceededException(scope, result.resetSeconds);
    }
  }

  private async resolveGrants(userId: string) {
    const userRoles = createUserRolesRepository(this.db);
    const rolePermissions = createRolePermissionsRepository(this.db);

    const [roleSlugs, permissionSlugs] = await Promise.all([
      userRoles.listRoleSlugsByUserId(userId),
      rolePermissions.listPermissionSlugsByUserId(userId)
    ]);

    return { roleSlugs, permissionSlugs };
  }

  private async verifyRefreshToken(refreshToken: string): Promise<RefreshTokenClaims> {
    try {
      const claims = await this.jwtService.verifyAsync<RefreshTokenClaims>(refreshToken, {
        secret: this.env.JWT_REFRESH_SECRET
      });

      if (claims.scope !== "admin_refresh") {
        throw new Error("wrong scope");
      }

      return claims;
    } catch {
      throw new UnauthorizedException("Invalid or expired refresh token");
    }
  }

  private signAccessToken(userId: string, tenantId: string, roles: string[], permissions: string[]): string {
    const claims: AccessTokenClaims = { sub: userId, tenantId, roles, permissions, scope: "admin" };
    return this.jwtService.sign(claims, {
      secret: this.env.JWT_ACCESS_SECRET,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS
    });
  }

  private async issueRefreshToken(userId: string, tenantId: string): Promise<string> {
    const jti = randomUUID();
    await this.redis
      .multi()
      .set(refreshKey(jti), userId, "EX", REFRESH_TOKEN_TTL_SECONDS)
      .sadd(userRefreshSetKey(userId), jti)
      .expire(userRefreshSetKey(userId), REFRESH_TOKEN_TTL_SECONDS)
      .exec();

    const claims: RefreshTokenClaims = { sub: userId, tenantId, scope: "admin_refresh", jti };
    return this.jwtService.sign(claims, {
      secret: this.env.JWT_REFRESH_SECRET,
      expiresIn: REFRESH_TOKEN_TTL_SECONDS
    });
  }
}
