import { describe, expect, it } from "vitest";
import { resolveRequestId } from "./request-id.js";

const UUID = /^[0-9a-f-]{36}$/;

describe("resolveRequestId", () => {
  it("keeps a well-formed client correlation id", () => {
    expect(resolveRequestId("abc-123_X.y")).toBe("abc-123_X.y");
  });

  it.each([undefined, "", "a".repeat(65), "bad\nid", "x y", ["a", "b"]])("replaces %j with a uuid", (value) => {
    expect(resolveRequestId(value)).toMatch(UUID);
  });
});
