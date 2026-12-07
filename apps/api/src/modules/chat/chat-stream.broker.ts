import { randomUUID } from "node:crypto";
import { createLogger } from "@faqchatbot/logger";
import { Inject, Injectable, type MessageEvent, type OnModuleDestroy } from "@nestjs/common";
// NestJS resolves this constructor-injected class via emitDecoratorMetadata,
// which needs a real (non `import type`) reference.
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { Redis } from "ioredis";
import { Observable, Subject } from "rxjs";
import { REDIS } from "../core/core.module.js";

const CHANNEL_PREFIX = "chat:stream:";

type Envelope = { from: string; data: string };

// Fans events out to every API instance: local subscribers get them synchronously,
// other instances get them via Redis pub/sub (one channel per open conversation).
// Events published before a remote instance finishes SUBSCRIBE are lost for it; the
// widget opens the SSE stream before posting, so that window is not hit in practice.
@Injectable()
export class ChatStreamBroker implements OnModuleDestroy {
  private readonly instanceId = randomUUID();
  private readonly subjects = new Map<string, Subject<MessageEvent>>();
  private readonly logger = createLogger("chat-stream");
  private subscriber: Redis | null = null;

  constructor(@Inject(REDIS) private readonly redis: Redis) {}

  stream(conversationId: string): Observable<MessageEvent> {
    return new Observable<MessageEvent>((observer) => {
      let subject = this.subjects.get(conversationId);
      if (!subject) {
        subject = new Subject<MessageEvent>();
        this.subjects.set(conversationId, subject);
        this.getSubscriber()
          .subscribe(CHANNEL_PREFIX + conversationId)
          .catch((error: unknown) => this.logFailure("chat_stream_subscribe_failed", conversationId, error));
      }

      const current = subject;
      const subscription = current.subscribe(observer);

      return () => {
        subscription.unsubscribe();
        if (!current.observed && this.subjects.get(conversationId) === current) {
          this.subjects.delete(conversationId);
          this.subscriber
            ?.unsubscribe(CHANNEL_PREFIX + conversationId)
            .catch((error: unknown) => this.logFailure("chat_stream_unsubscribe_failed", conversationId, error));
        }
      };
    });
  }

  emit(conversationId: string, payload: unknown): void {
    const data = JSON.stringify(payload);
    this.subjects.get(conversationId)?.next({ data });

    const envelope: Envelope = { from: this.instanceId, data };
    this.redis
      .publish(CHANNEL_PREFIX + conversationId, JSON.stringify(envelope))
      .catch((error: unknown) => this.logFailure("chat_stream_publish_failed", conversationId, error));
  }

  async onModuleDestroy(): Promise<void> {
    await this.subscriber?.quit();
    this.subscriber = null;
  }

  // Lazy: instances that only emit never open the extra subscriber connection.
  private getSubscriber(): Redis {
    if (!this.subscriber) {
      this.subscriber = this.redis.duplicate();
      this.subscriber.on("message", (channel: string, raw: string) => this.deliverRemote(channel, raw));
    }

    return this.subscriber;
  }

  private deliverRemote(channel: string, raw: string): void {
    const envelope = JSON.parse(raw) as Envelope;
    if (envelope.from === this.instanceId) {
      return;
    }

    this.subjects.get(channel.slice(CHANNEL_PREFIX.length))?.next({ data: envelope.data });
  }

  private logFailure(event: string, conversationId: string, error: unknown): void {
    this.logger.error(event, {
      conversationId,
      reason: error instanceof Error ? error.message : "unknown"
    });
  }
}
