import { lookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { AgentRoutingError } from "./agent-adapter.js";

// Agent URLs are tenant-supplied: never let the API call loopback, private, link-local (cloud metadata) or
// reserved ranges on their behalf.
const blocked = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.168.0.0", 16],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4]
] as const) {
  blocked.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["fc00::", 7],
  ["fe80::", 10],
  ["ff00::", 8]
] as const) {
  blocked.addSubnet(network, prefix, "ipv6");
}

export const isBlockedAddress = (address: string): boolean => {
  const mapped = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(address);
  const ip = mapped?.[1] ?? address;
  const family = isIP(ip);
  return family === 0 || blocked.check(ip, family === 4 ? "ipv4" : "ipv6");
};

// Escape hatch for agents legitimately hosted on an internal network (comma-separated hostnames).
const allowlistedHosts = (): Set<string> =>
  new Set(
    (process.env.AGENT_EGRESS_ALLOWLIST ?? "")
      .split(",")
      .map((host) => host.trim().toLowerCase())
      .filter(Boolean),
  );

type Resolve = (host: string, options: { all: true }) => Promise<{ address: string }[]>;

// ponytail: checks the resolved addresses before the request, so a DNS answer that changes between this
// lookup and fetch's own (rebinding) is not covered; pin the IP with an undici dispatcher if that matters.
export const assertPublicDestination = async (rawUrl: string, resolve: Resolve = lookup): Promise<void> => {
  let url: URL;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new AgentRoutingError("Invalid agent provider URL");
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") {
    throw new AgentRoutingError("Agent provider URL must use http or https");
  }

  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (allowlistedHosts().has(host)) {
    return;
  }

  const addresses = isIP(host)
    ? [{ address: host }]
    : await resolve(host, { all: true }).catch(() => {
        throw new AgentRoutingError("Could not resolve the agent provider host");
      });

  if (addresses.length === 0 || addresses.some(({ address }) => isBlockedAddress(address))) {
    throw new AgentRoutingError("Agent provider URL points to a private or reserved address");
  }
};
