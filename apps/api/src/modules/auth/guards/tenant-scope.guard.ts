import type { CanActivate, ExecutionContext } from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import { assertTenantAccess } from "../tenant-access.js";
import type { AuthenticatedRequest } from "./jwt-auth.guard.js";

// Runs after JwtAuthGuard: any route with an `:id` tenant param is confined to the caller's tenant.
@Injectable()
export class TenantScopeGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest & { params?: { id?: string } }>();
    const tenantId = request.params?.id;

    if (tenantId !== undefined) {
      assertTenantAccess(request.user, tenantId);
    }

    return true;
  }
}
