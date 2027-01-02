import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.public';
import { FileModule } from '../file/file.public';
import { InvitationAdminRepository } from './invitation.admin.repository';
import { InvitationService } from './invitation.service';
import { MemberLoginService } from './member-login.service';
import { TeamController } from './team.controller';
import { TeamHome } from './team.home';
import { TeamService } from './team.service';

@Module({
  imports: [AuthModule, FileModule],
  controllers: [TeamController],
  providers: [
    TeamService,
    MemberLoginService,
    InvitationService,
    InvitationAdminRepository,
    TeamHome,
  ],
})
export class TeamModule {}
