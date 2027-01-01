import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.public';
import { InvitationAdminRepository } from './invitation.admin.repository';
import { InvitationService } from './invitation.service';
import { TeamController } from './team.controller';
import { TeamService } from './team.service';

@Module({
  imports: [AuthModule],
  controllers: [TeamController],
  providers: [TeamService, InvitationService, InvitationAdminRepository],
})
export class TeamModule {}
