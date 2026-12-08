import { randomUUID } from "node:crypto";
import { parseEnvironment } from "@faqchatbot/config";
import { HttpStatus, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { Redis } from "ioredis";
import type { Sql } from "postgres";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { hashPassword } from "../../auth/password.js";
import { createDatabase, type Database } from "../../db/client.js";
import { createPermissionsRepository } from "../../db/repositories/permissions.repository.js";
import { createPlansRepository } from "../../db/repositories/plans.repository.js";
import { createRolePermissionsRepository } from "../../db/repositories/role-permissions.repository.js";
import { createRolesRepository } from "../../db/repositories/roles.repository.js";
import { createTenantsRepository } from "../../db/repositories/tenants.repository.js";
import { createUserRolesRepository } from "../../db/repositories/user-roles.repository.js";
import { createUsersRepository } from "../../db/repositories/users.repository.js";
import { createAuditLogsRepository } from "../../db/repositories/audit-logs.repository.js";
import { RateLimiterService } from "../rate-limit/rate-limiter.service.js";
import { AuthService } from "./auth.service.js";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("DATABASE_URL is required to run repository integration tests");
}

let db: Database;
let client: Sql;
let authService: AuthService;
let redis: Redis;

// A fresh "IP" per call keeps tests (and re-runs within the window) out of each other's buckets.
const anyIp = () => randomUUID();

const createLoggedInFixture = async (password: string) => {
  const plans = createPlansRepository(db);
  const tenants = createTenantsRepository(db);
  const users = createUsersRepository(db);
  const roles = createRolesRepository(db);
  const permissions = createPermissionsRepository(db);
  const rolePermissions = createRolePermissionsRepository(db);
  const userRoles = createUserRolesRepository(db);

  const plan = await plans.create({ slug: `plan-${randomUUID()}`, name: "Starter" });
  const tenant = await tenants.create({
    publicId: `tenant-${randomUUID()}`,
    name: "Acme Inc",
    planId: plan.id
  });
  const email = `admin-${randomUUID()}@example.com`;
  const user = await users.create({
    tenantId: tenant.id,
    email,
    passwordHash: await hashPassword(password)
  });
  const role = await roles.create({ tenantId: tenant.id, slug: "admin", name: "Admin" });
  const permission = await permissions.create({ slug: `tenants:write-${randomUUID()}` });
  await rolePermissions.assign(role.id, permission.id);
  await userRoles.assign(user.id, role.id);

  return { email, user, tenant };
};

beforeAll(() => {
  ({ db, client } = createDatabase(databaseUrl));
  const env = parseEnvironment(process.env);
  redis = new Redis(env.REDIS_URL);
  authService = new AuthService(db, env, new JwtService(), new RateLimiterService(redis), redis);
});

afterAll(async () => {
  await client.end();
  redis.disconnect();
});

describe("AuthService.login", () => {
  it("issues an access token with the granted roles and permissions", async () => {
    const password = "correct horse battery staple";
    const { email, user } = await createLoggedInFixture(password);

    const result = await authService.login(email, password, anyIp());

    expect(result.user).toEqual({ id: user.id, email, tenantId: user.tenantId, roles: ["admin"] });
    expect(result.expiresInSeconds).toBeGreaterThan(0);
    expect(result.accessToken).not.toBe(result.refreshToken);
  });

  it("rejects a wrong password", async () => {
    const { email } = await createLoggedInFixture("correct horse battery staple");

    await expect(authService.login(email, "wrong password", anyIp())).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("rejects an unknown email", async () => {
    await expect(
      authService.login(`missing-${randomUUID()}@example.com`, "correct horse battery staple"),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});

describe("AuthService.login hardening", () => {
  it("throttles repeated attempts against the same email", async () => {
    const { email } = await createLoggedInFixture("correct horse battery staple");
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await expect(authService.login(email, "wrong password", anyIp())).rejects.toBeInstanceOf(UnauthorizedException);
    }

    await expect(authService.login(email, "correct horse battery staple", anyIp())).rejects.toMatchObject({
      status: HttpStatus.TOO_MANY_REQUESTS
    });
  });

  it("records failed attempts in the audit log", async () => {
    const { email, user, tenant } = await createLoggedInFixture("correct horse battery staple");
    const ip = anyIp();

    await expect(authService.login(email, "wrong password", ip)).rejects.toBeInstanceOf(UnauthorizedException);

    const logs = await createAuditLogsRepository(db).listByTenantId(tenant.id, {});
    expect(logs).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ action: "auth.login_failed", targetId: user.id, metadata: { ip } })
      ]),
    );
  });
});

describe("AuthService.refresh", () => {
  it("issues a new access token from a valid refresh token", async () => {
    const password = "correct horse battery staple";
    const { email } = await createLoggedInFixture(password);
    const { refreshToken } = await authService.login(email, password, anyIp());

    const result = await authService.refresh(refreshToken, anyIp());

    expect(result.accessToken).toBeTruthy();
    expect(result.expiresInSeconds).toBeGreaterThan(0);
  });

  it("rotates the refresh token and treats reuse of the old one as theft", async () => {
    const password = "correct horse battery staple";
    const { email } = await createLoggedInFixture(password);
    const { refreshToken: first } = await authService.login(email, password, anyIp());

    const { refreshToken: second } = await authService.refresh(first, anyIp());
    expect(second).not.toBe(first);

    await expect(authService.refresh(first, anyIp())).rejects.toBeInstanceOf(UnauthorizedException);
    // Reuse revoked the whole family, including the token issued by the legitimate rotation.
    await expect(authService.refresh(second, anyIp())).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("stops accepting a refresh token after logout", async () => {
    const password = "correct horse battery staple";
    const { email } = await createLoggedInFixture(password);
    const { refreshToken } = await authService.login(email, password, anyIp());

    await authService.logout(refreshToken);

    await expect(authService.refresh(refreshToken, anyIp())).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(authService.logout("not-a-jwt")).resolves.toBeUndefined();
  });

  it("rejects a malformed refresh token", async () => {
    await expect(authService.refresh("not-a-jwt", anyIp())).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("rejects an access token presented as a refresh token", async () => {
    const password = "correct horse battery staple";
    const { email } = await createLoggedInFixture(password);
    const { accessToken } = await authService.login(email, password, anyIp());

    await expect(authService.refresh(accessToken, anyIp())).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
