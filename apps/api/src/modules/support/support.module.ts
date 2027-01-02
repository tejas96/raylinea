import { Module } from '@nestjs/common';
import { SupportAdminRepository } from './support.admin.repository';
import { SupportController } from './support.controller';
import { SupportService } from './support.service';

@Module({
  controllers: [SupportController],
  providers: [SupportAdminRepository, SupportService],
})
export class SupportModule {}
