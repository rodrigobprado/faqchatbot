import { ForbiddenException } from "@nestjs/common";
import { describe, expect, it, vi } from "vitest";
import type { AuthenticatedAdminRequest } from "./tenants.controller.js";

const TENANT_ID = "11111111-1111-1111-1111-111111111111";
const platform = { user: { sub: "root", tenantId: "t0", permissions: ["tenants:read", "platform:admin"] } } as unknown as AuthenticatedAdminRequest;
const tenantAdmin = { user: { sub: "u1", tenantId: TENANT_ID, permissions: ["tenants:read"] } } as unknown as AuthenticatedAdminRequest;
import type { TenantsService } from "./tenants.service.js";
import { SystemLogsController } from "./system-logs.controller.js";

describe("SystemLogsController", () => {
  it("delegates listing system logs with filters", async () => {
    const listSystemLogs = vi.fn().mockResolvedValue([{ id: "log-1", level: "error" }]);
    const controller = new SystemLogsController({ listSystemLogs } as unknown as TenantsService);

    const result = await controller.list(platform, {
      tenantId: "11111111-1111-1111-1111-111111111111",
      level: "error",
      limit: 25,
      offset: 0
    });

    expect(listSystemLogs).toHaveBeenCalledWith({
      tenantId: "11111111-1111-1111-1111-111111111111",
      level: "error",
      limit: 25,
      offset: 0
    });
    expect(result).toEqual([{ id: "log-1", level: "error" }]);
  });

  it("forwards an empty filter when no query is provided", async () => {
    const listSystemLogs = vi.fn().mockResolvedValue([]);
    const controller = new SystemLogsController({ listSystemLogs } as unknown as TenantsService);

    const result = await controller.list(platform, {});

    expect(listSystemLogs).toHaveBeenCalledWith({});
    expect(result).toEqual([]);
  });

  it("confines a tenant admin to their own tenant's logs", async () => {
    const listSystemLogs = vi.fn().mockResolvedValue([]);
    const controller = new SystemLogsController({ listSystemLogs } as unknown as TenantsService);

    await controller.list(tenantAdmin, {});
    expect(listSystemLogs).toHaveBeenCalledWith(expect.objectContaining({ tenantId: TENANT_ID }));

    expect(() => controller.list(tenantAdmin, { tenantId: "22222222-2222-2222-2222-222222222222" })).toThrow(
      ForbiddenException,
    );
  });
});
