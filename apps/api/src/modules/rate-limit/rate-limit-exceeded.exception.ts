import { HttpException, HttpStatus } from "@nestjs/common";

export class RateLimitExceededException extends HttpException {
  constructor(scope: string, retryAfterSeconds: number) {
    super(`Rate limit exceeded for scope "${scope}". Retry in ${retryAfterSeconds}s.`, HttpStatus.TOO_MANY_REQUESTS);
  }
}
