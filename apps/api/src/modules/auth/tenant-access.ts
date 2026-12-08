import { ForbiddenException } from "@nestjs/common";
import type { AccessTokenClaims } from "./access-token-claims.js";

// Granted only to the platform_admin role (via seed). Everyone else is confined to their own tenant.
export const PLATFORM_ADMIN_PERMISSION = "platform:admin";
export const PLATFORM_ADMIN_ROLE = "platform_admin";

export const isPlatformAdmin = (user: Pick<AccessTokenClaims, "permissions">): boolean =>
  user.permissions.includes(PLATFORM_ADMIN_PERMISSION);

export const assertTenantAccess = (user: AccessTokenClaims, tenantId: string): void => {
  if (!isPlatformAdmin(user) && user.tenantId !== tenantId) {
    throw new ForbiddenException("Access to this tenant is not allowed");
  }
};

// An actor may only hand out permissions they already hold, so tenant admins cannot escalate.
export const assertCanGrant = (user: AccessTokenClaims, permissionSlugs: readonly string[]): void => {
  const held = new Set(user.permissions);
  const missing = permissionSlugs.filter((slug) => !held.has(slug));
  if (missing.length > 0) {
    throw new ForbiddenException(`Cannot grant permissions you do not hold: ${missing.join(", ")}`);
  }
};
