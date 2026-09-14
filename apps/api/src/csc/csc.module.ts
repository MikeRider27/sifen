import { Module } from "@nestjs/common";
import { CscController } from "./csc.controller";
import { CscService } from "./csc.service";

@Module({
  controllers: [CscController],
  providers: [CscService],
})
export class CscModule {}
