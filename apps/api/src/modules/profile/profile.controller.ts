import { Controller, Inject, Req } from '@nestjs/common';
import { type Me, profileContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { actorOf, signedInOf, traceOf } from '../../common/auth/actor';
import { sessionSecretOf } from '../../common/auth/cookies';
import { MeService, RecoveryService, SessionsService } from '../auth/auth.public';
import { ProfileService } from './profile.service';

@Controller()
export class ProfileController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(ProfileService) private readonly profiles: ProfileService,
    @Inject(RecoveryService) private readonly recovery: RecoveryService,
    @Inject(SessionsService) private readonly sessions: SessionsService,
    @Inject(MeService) private readonly me: MeService,
  ) {}

  @TsRestHandler(profileContract)
  @RouteAccessMap(profileContract, {
    change: 'signed-in',
    changeLogin: 'signed-in',
    changePhoto: 'member',
    makeRecoveryCode: 'signed-in',
    askDeletion: 'signed-in',
    cancelDeletion: 'signed-in',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(profileContract, {
      change: async ({ body }) => {
        await this.profiles.change(signedInOf(req), body);
        return { status: 200, body: await this.meAgain(req) };
      },
      changeLogin: async ({ body }) => {
        await this.profiles.changeLogin(signedInOf(req), body);
        return { status: 200, body: await this.meAgain(req) };
      },
      changePhoto: async ({ body }) => {
        await this.profiles.changePhoto(signedInOf(req), actorOf(req), body.fileId);
        return { status: 200, body: await this.meAgain(req) };
      },
      makeRecoveryCode: async ({ body }) => ({
        status: 200,
        body: { code: await this.recovery.make(signedInOf(req), body.password) },
      }),
      askDeletion: async ({ body }) => ({
        status: 200,
        body: await this.profiles.askDeletion(signedInOf(req), body.password),
      }),
      cancelDeletion: async () => {
        await this.profiles.cancelDeletion(signedInOf(req));
        return { status: 204, body: undefined };
      },
    });
  }

  private async meAgain(req: Request): Promise<Me> {
    return this.me.of(await this.sessions.reread(sessionSecretOf(req), traceOf(req)));
  }
}
