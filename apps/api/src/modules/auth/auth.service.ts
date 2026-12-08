import { randomUUID } from "node:crypto";
import type { AdminLoginResponse, RefreshTokenResponse } from "@faqchatbot/contracts";
import type { PlatformEnvironment } from "@faqchatbot/config";
import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
// NestJS resolves this constructor-injected class via emitDecoratorMetadata,
// which needs a real (non `import type`) reference.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { JwtService } from "@nestjs/jwt";
import { hashPassword, verifyPassword } from "../../auth/password.js";
import type { Database } from "../../db/client.js";
import { createAuditLogsRepository } from "../../db/repositories/audit-logs.repository.js";
import { createRolePermissionsRepository } from "../../db/repositories/role-permissions.repository.js";
import { createUserRolesRepository } from "../../db/repositories/user-roles.repository.js";
import { createUsersRepository } from "../../db/repositories/users.repository.js";
import type { AccessTokenClaims } from "./access-token-claims.js";
import { DATABASE, ENV } from "../core/core.module.js";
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
};

@Injectable()
export class AuthService {
  constructor(
    @Inject(DATABASE) private readonly db: Database,
    @Inject(ENV) private readonly env: PlatformEnvironment,
    private readonly jwtService: JwtService,
    private readonly limiter: RateLimiterService,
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
      refreshToken: this.signRefreshToken(user.id, user.tenantId),
      expiresInSeconds: ACCESS_TOKEN_TTL_SECONDS,
      user: { id: user.id, email: user.email, tenantId: user.tenantId, roles: roleSlugs }
    };
  }

  async refresh(refreshToken: string, clientIp: string): Promise<RefreshTokenResponse> {
    await this.throttle("refresh_ip", clientIp, LOGIN_LIMITS.refreshIp);
    const claims = await this.verifyRefreshToken(refreshToken);

    const users = createUsersRepository(this.db);
    const user = await users.findById(claims.sub);

    if (!user || user.status !== "active") {
      throw new UnauthorizedException("User is no longer active");
    }

    const { roleSlugs, permissionSlugs } = await this.resolveGrants(user.id);

    return {
      accessToken: this.signAccessToken(user.id, user.tenantId, roleSlugs, permissionSlugs),
      expiresInSeconds: ACCESS_TOKEN_TTL_SECONDS
    };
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

  private signRefreshToken(userId: string, tenantId: string): string {
    const claims: RefreshTokenClaims = { sub: userId, tenantId, scope: "admin_refresh" };
    return this.jwtService.sign(claims, {
      secret: this.env.JWT_REFRESH_SECRET,
      expiresIn: REFRESH_TOKEN_TTL_SECONDS
    });
  }
}
