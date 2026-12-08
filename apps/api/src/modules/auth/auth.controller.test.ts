import { describe, expect, it, vi } from "vitest";
import type { AuthService } from "./auth.service.js";
import { AuthController } from "./auth.controller.js";

describe("AuthController", () => {
  it("delegates login to AuthService with the request credentials", async () => {
    const login = vi.fn().mockResolvedValue({ accessToken: "a", refreshToken: "r", expiresInSeconds: 900 });
    const controller = new AuthController({ login } as unknown as AuthService);

    const result = await controller.login({ email: "admin@example.com", password: "correct horse battery" }, "203.0.113.7");

    expect(login).toHaveBeenCalledWith("admin@example.com", "correct horse battery", "203.0.113.7");
    expect(result.accessToken).toBe("a");
  });

  it("delegates refresh to AuthService with the refresh token", async () => {
    const refresh = vi.fn().mockResolvedValue({ accessToken: "new-a", expiresInSeconds: 900 });
    const controller = new AuthController({ refresh } as unknown as AuthService);

    const result = await controller.refresh({ refreshToken: "refresh-token" }, "203.0.113.7");

    expect(refresh).toHaveBeenCalledWith("refresh-token", "203.0.113.7");
    expect(result.accessToken).toBe("new-a");
  });

  it("delegates logout to AuthService", async () => {
    const logout = vi.fn().mockResolvedValue(undefined);
    const controller = new AuthController({ logout } as unknown as AuthService);

    await controller.logout({ refreshToken: "refresh-token" });

    expect(logout).toHaveBeenCalledWith("refresh-token");
  });
});
