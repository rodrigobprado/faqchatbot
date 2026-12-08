import { JwtModule } from "@nestjs/jwt";
import { RateLimitModule } from "../rate-limit/rate-limit.module.js";
import { Module } from "@nestjs/common";
import { ApiKeyService } from "./api-key.service.js";
import { AuthController } from "./auth.controller.js";
import { AuthService } from "./auth.service.js";

@Module({
  imports: [JwtModule.register({}), RateLimitModule],
  controllers: [AuthController],
  providers: [AuthService, ApiKeyService],
  exports: [ApiKeyService]
})
export class AuthModule {}
