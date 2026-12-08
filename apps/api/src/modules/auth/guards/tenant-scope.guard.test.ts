import type { ExecutionContext } from "@nestjs/common";
import { ForbiddenException } from "@nestjs/common";
import { describe, expect, it } from "vitest";
import type { AccessTokenClaims } from "../access-token-claims.js";
import { TenantScopeGuard } from "./tenant-scope.guard.js";

const context = (user: AccessTokenClaims, params: Record<string, string>): ExecutionContext =>
  ({ switchToHttp: () => ({ getRequest: () => ({ user, params }) }) }) as unknown as ExecutionContext;

const user = (tenantId: string, permissions: string[]): AccessTokenClaims => ({
  sub: "u1",
  tenantId,
  roles: [],
  permissions,
  scope: "admin"
});

describe("TenantScopeGuard", () => {
  const guard = new TenantScopeGuard();

  it("allows a tenant user on their own tenant", () => {
    expect(guard.canActivate(context(user("t1", ["tenants:read"]), { id: "t1" }))).toBe(true);
  });

  it("rejects a tenant user on another tenant", () => {
    expect(() => guard.canActivate(context(user("t1", ["tenants:write"]), { id: "t2" }))).toThrow(ForbiddenException);
  });

  it("allows a platform admin on any tenant", () => {
    expect(guard.canActivate(context(user("t0", ["platform:admin"]), { id: "t2" }))).toBe(true);
  });

  it("ignores routes without a tenant id", () => {
    expect(guard.canActivate(context(user("t1", []), {}))).toBe(true);
  });
});
