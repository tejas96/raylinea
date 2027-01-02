import { Module } from '@nestjs/common';
import { MarketModule } from '../market/market.public';
import { AccountsAdminRepository } from './accounts.admin.repository';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { MeService } from './me.service';
import { PasswordsService } from './passwords.service';
import { PlacesService } from './places.service';
import { RecoveryAdminRepository } from './recovery.admin.repository';
import { RecoveryService } from './recovery.service';
import { SessionsAdminRepository } from './sessions.admin.repository';
import { SessionsService } from './sessions.service';

@Module({
  imports: [MarketModule],
  controllers: [AuthController],
  providers: [
    AccountsAdminRepository,
    SessionsAdminRepository,
    SessionsService,
    AuthService,
    PasswordsService,
    PlacesService,
    RecoveryAdminRepository,
    RecoveryService,
    MeService,
  ],
  exports: [
    AccountsAdminRepository,
    SessionsAdminRepository,
    SessionsService,
    PasswordsService,
    PlacesService,
    RecoveryService,
    MeService,
  ],
})
export class AuthModule {}
