import type * as Dns from "node:dns/promises";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { vi } from "vitest";

// Agent URLs in tests use fake hostnames; resolve them to a public documentation IP so the egress
// guard (egress-guard.ts) lets stubbed fetch calls through. egress-guard.test.ts injects its own resolver.
vi.mock("node:dns/promises", async (importOriginal) => ({
  ...(await importOriginal<typeof Dns>()),
  lookup: vi.fn(() => Promise.resolve([{ address: "203.0.113.10", family: 4 }]))
}));

const envPath = fileURLToPath(new URL("../../.env", import.meta.url));

if (existsSync(envPath)) {
  process.loadEnvFile(envPath);
}
