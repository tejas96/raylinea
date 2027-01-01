import { Global, Module } from '@nestjs/common';
import { SESSION_RESOLVER } from '@raylinea/contracts';
import { StudioSessionController } from './session.controller';
import { StudioPersonRepository } from './session.person.repository';
import { StudioSessionResolver } from './session.resolver.service';
import { StudioTokenService } from './session.token.service';

/** Global as Raylinea's sign-in is: the guard and the customer's page ask who somebody is. */
@Global()
@Module({
  controllers: [StudioSessionController],
  providers: [
    StudioTokenService,
    StudioPersonRepository,
    { provide: SESSION_RESOLVER, useClass: StudioSessionResolver },
  ],
  exports: [SESSION_RESOLVER, StudioTokenService],
})
export class SessionModule {}
