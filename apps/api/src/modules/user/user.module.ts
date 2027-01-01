import { Module } from '@nestjs/common';
import { CompanyModule } from '@raylinea/server/company';
import { FileModule } from '@raylinea/server/file';
import { UserController } from './user.controller';
import { UserPhotoRepository } from './user.photo.repository';
import { UserService } from './user.service';

@Module({
  imports: [CompanyModule, FileModule],
  controllers: [UserController],
  providers: [UserService, UserPhotoRepository],
})
export class UserModule {}
