import type { MessageContent } from "@faqchatbot/contracts";
import { AgentRoutingError } from "./agent-adapter.js";
import { assertPublicDestination } from "./egress-guard.js";

export const extractMessageText = (content: MessageContent): string => {
  if (content.type === "text") {
    return content.text;
  }
  if (content.type === "markdown") {
    return content.markdown;
  }
  return `[${content.type}]`;
};

export const requireWebhookUrl = (webhookUrl: string | null | undefined): string => {
  if (!webhookUrl) {
    throw new AgentRoutingError("No webhook configured for this tenant");
  }
  return webhookUrl;
};

export type JsonPostOptions = {
  url: string;
  headers?: Record<string, string>;
  body: unknown;
  timeoutMs: number;
};

export const postJson = async ({ url, headers = {}, body, timeoutMs }: JsonPostOptions): Promise<unknown> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), Math.max(timeoutMs, 1));

  try {
    await assertPublicDestination(url);
    // A redirect could bounce to an internal address the guard never saw; 3xx falls into !ok below.
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...headers },
      body: JSON.stringify(body),
      signal: controller.signal,
      redirect: "manual"
    });

    if (!response.ok) {
      throw new AgentRoutingError(`Agent provider responded with status ${response.status}`);
    }

    const payload: unknown = await response.json();
    return payload;
  } catch (error) {
    if (error instanceof AgentRoutingError) {
      throw error;
    }
    throw new AgentRoutingError("Failed to reach the agent provider");
  } finally {
    clearTimeout(timeout);
  }
};

const MARKDOWN_HINTS = ["\n#", "\n-", "**", "```", "](", "\n1. "];

export const normalizeAssistantText = (raw: string): MessageContent => {
  const text = raw.trim();
  if (text.length === 0) {
    throw new AgentRoutingError("Agent provider returned an empty response");
  }

  const looksLikeMarkdown = MARKDOWN_HINTS.some((hint) => text.includes(hint));
  return looksLikeMarkdown ? { type: "markdown", markdown: text } : { type: "text", text };
};

const asString = (value: unknown): string | null =>
  typeof value === "string" && value.trim().length > 0 ? value : null;

type UnknownRecord = Record<string, unknown>;
const isRecord = (value: unknown): value is UnknownRecord =>
  typeof value === "object" && value !== null;

const readPath = (payload: unknown, path: string): unknown => {
  let current: unknown = payload;
  for (const key of path.split(".")) {
    if (!isRecord(current)) {
      return undefined;
    }
    current = current[key];
  }
  return current;
};

const textAt = (payload: unknown, path: string): string | null => {
  const value = readPath(payload, path);
  return Array.isArray(value) ? collectArrayText(value) : asString(value);
};

export const pickResponseText = (payload: unknown, paths: readonly string[]): string => {
  for (const path of paths) {
    const text = textAt(payload, path);
    if (text) {
      return text;
    }
  }

  throw new AgentRoutingError("Unexpected response shape from agent provider");
};

const collectRecordText = (record: UnknownRecord, depth: number, parts: string[]): void => {
  const direct = asString(record.text) ?? asString(record.content) ?? asString(record.value);
  if (direct) {
    parts.push(direct);
    return;
  }

  for (const value of Object.values(record)) {
    if (!Array.isArray(value)) {
      continue;
    }
    const nested = collectArrayText(value, depth + 1);
    if (nested) {
      parts.push(nested);
      break;
    }
  }
};

const collectItemText = (item: unknown, depth: number, parts: string[]): void => {
  if (typeof item === "string") {
    const text = asString(item);
    if (text) {
      parts.push(text);
    }
    return;
  }

  if (Array.isArray(item)) {
    const nested = collectArrayText(item, depth + 1);
    if (nested) {
      parts.push(nested);
    }
    return;
  }

  if (isRecord(item)) {
    collectRecordText(item, depth, parts);
  }
};

const collectArrayText = (items: readonly unknown[], depth = 0): string | null => {
  if (depth > 4) {
    return null;
  }

  const parts: string[] = [];
  for (const item of items) {
    collectItemText(item, depth, parts);
  }
  return parts.length > 0 ? parts.join("") : null;
};
