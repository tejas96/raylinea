import { Module } from '@nestjs/common';
import { FileAdminRepository } from './file.admin.repository';
import { FileController } from './file.controller';
import { FileService } from './file.service';

@Module({
  controllers: [FileController],
  providers: [FileService, FileAdminRepository],
  exports: [FileService],
})
export class FileModule {}
