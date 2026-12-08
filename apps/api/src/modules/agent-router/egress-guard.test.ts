import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentRoutingError } from "./agent-adapter.js";
import { assertPublicDestination, isBlockedAddress } from "./egress-guard.js";

const resolvesTo = (...addresses: string[]) => vi.fn(() => Promise.resolve(addresses.map((address) => ({ address }))));

describe("isBlockedAddress", () => {
  it.each([
    "127.0.0.1",
    "10.1.2.3",
    "172.20.0.5",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "::1",
    "::",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "not-an-ip"
  ])("blocks %s", (address) => {
    expect(isBlockedAddress(address)).toBe(true);
  });

  it.each(["8.8.8.8", "203.0.113.10", "2606:4700:4700::1111"])("allows %s", (address) => {
    expect(isBlockedAddress(address)).toBe(false);
  });
});

describe("assertPublicDestination", () => {
  afterEach(() => {
    delete process.env.AGENT_EGRESS_ALLOWLIST;
  });

  it("allows a hostname resolving only to public addresses", async () => {
    await expect(assertPublicDestination("https://agent.example.com/hook", resolvesTo("93.184.216.34"))).resolves.toBeUndefined();
  });

  it("rejects a hostname with any private address (rebinding-style split answers)", async () => {
    await expect(
      assertPublicDestination("https://agent.example.com", resolvesTo("93.184.216.34", "10.0.0.7")),
    ).rejects.toBeInstanceOf(AgentRoutingError);
  });

  it.each(["http://127.0.0.1:6379", "http://169.254.169.254/latest/meta-data", "http://[::1]:5432"])(
    "rejects the IP literal %s without resolving",
    async (url) => {
      const resolve = resolvesTo();
      await expect(assertPublicDestination(url, resolve)).rejects.toBeInstanceOf(AgentRoutingError);
      expect(resolve).not.toHaveBeenCalled();
    },
  );

  it("rejects non-http schemes and unresolvable hosts", async () => {
    await expect(assertPublicDestination("file:///etc/passwd", resolvesTo())).rejects.toBeInstanceOf(AgentRoutingError);
    const failing = vi.fn(() => Promise.reject(new Error("ENOTFOUND")));
    await expect(assertPublicDestination("https://nope.invalid", failing)).rejects.toBeInstanceOf(AgentRoutingError);
  });

  it("lets allowlisted internal hosts through", async () => {
    process.env.AGENT_EGRESS_ALLOWLIST = "n8n.internal, other.internal";
    const resolve = resolvesTo("10.0.0.7");
    await expect(assertPublicDestination("http://n8n.internal:5678/webhook", resolve)).resolves.toBeUndefined();
    expect(resolve).not.toHaveBeenCalled();
  });
});
