import { randomUUID } from "node:crypto";
import { Redis } from "ioredis";
import { firstValueFrom, take, toArray } from "rxjs";
import { afterAll, describe, expect, it } from "vitest";
import { ChatStreamBroker } from "./chat-stream.broker.js";

const redisUrl = process.env.REDIS_URL;
if (!redisUrl) {
  throw new Error("REDIS_URL is required to run chat stream broker integration tests");
}

const redis = new Redis(redisUrl);
const brokers: ChatStreamBroker[] = [];

const createBroker = () => {
  const broker = new ChatStreamBroker(redis);
  brokers.push(broker);
  return broker;
};

const subscriberCount = async (conversationId: string) => {
  const [, count] = (await redis.pubsub("NUMSUB", `chat:stream:${conversationId}`)) as [string, number];
  return count;
};

const waitForSubscribers = async (conversationId: string, expected: number) => {
  for (let attempt = 0; attempt < 50; attempt += 1) {
    if ((await subscriberCount(conversationId)) === expected) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  throw new Error(`Expected ${expected} subscribers on ${conversationId}`);
};

afterAll(async () => {
  await Promise.all(brokers.map((broker) => broker.onModuleDestroy()));
  await redis.quit();
});

describe("ChatStreamBroker", () => {
  it("delivers emitted events to a subscriber of the same conversation", async () => {
    const broker = createBroker();
    const conversationId = randomUUID();

    const events = firstValueFrom(broker.stream(conversationId).pipe(take(2), toArray()));

    broker.emit(conversationId, { type: "typing" });
    broker.emit(conversationId, { type: "token", token: "Ola" });

    expect(await events).toEqual([
      { data: JSON.stringify({ type: "typing" }) },
      { data: JSON.stringify({ type: "token", token: "Ola" }) }
    ]);
  });

  it("keeps streams isolated per conversationId", async () => {
    const broker = createBroker();
    const conversationA = randomUUID();

    const events = firstValueFrom(broker.stream(conversationA).pipe(take(1)));

    broker.emit(randomUUID(), { type: "typing" });
    broker.emit(conversationA, { type: "token", token: "isolado" });

    expect(await events).toEqual({ data: JSON.stringify({ type: "token", token: "isolado" }) });
  });

  it("delivers events emitted on another instance exactly once, in order", async () => {
    const emitter = createBroker();
    const listener = createBroker();
    const conversationId = randomUUID();

    const events = firstValueFrom(listener.stream(conversationId).pipe(take(2), toArray()));
    await waitForSubscribers(conversationId, 1);

    emitter.emit(conversationId, { type: "typing" });
    emitter.emit(conversationId, { type: "token", token: "remoto" });

    expect(await events).toEqual([
      { data: JSON.stringify({ type: "typing" }) },
      { data: JSON.stringify({ type: "token", token: "remoto" }) }
    ]);
  });

  it("releases the redis subscription when the last client disconnects", async () => {
    const broker = createBroker();
    const conversationId = randomUUID();

    const first = broker.stream(conversationId).subscribe();
    const second = broker.stream(conversationId).subscribe();
    await waitForSubscribers(conversationId, 1);

    first.unsubscribe();
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(await subscriberCount(conversationId)).toBe(1);

    second.unsubscribe();
    await waitForSubscribers(conversationId, 0);
  });
});
