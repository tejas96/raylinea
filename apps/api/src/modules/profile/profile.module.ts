import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.public';
import { FileModule } from '../file/file.public';
import { ProfileAdminRepository } from './profile.admin.repository';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';

@Module({
  imports: [AuthModule, FileModule],
  controllers: [ProfileController],
  providers: [ProfileService, ProfileAdminRepository],
})
export class ProfileModule {}
