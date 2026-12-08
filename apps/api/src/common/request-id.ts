import { randomUUID } from "node:crypto";

const SAFE_CORRELATION_ID = /^[\w.-]{1,64}$/;

// Client-supplied ids end up in logs and response headers: accept only short, plain tokens.
export const resolveRequestId = (incoming: string | string[] | undefined): string =>
  typeof incoming === "string" && SAFE_CORRELATION_ID.test(incoming) ? incoming : randomUUID();
