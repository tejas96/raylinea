import { Controller, Inject, Req } from '@nestjs/common';
import { authContract, type Me } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { actorOf, findSession, signedInOf, traceOf } from '../../common/auth/actor';
import {
  clearSessionCookie,
  responseOf,
  sessionSecretOf,
  setSessionCookie,
} from '../../common/auth/cookies';
import { AuthService } from './auth.service';
import { MeService } from './me.service';
import { PasswordsService } from './passwords.service';
import { RecoveryService } from './recovery.service';
import { type OpenedSession, SessionsService } from './sessions.service';

@Controller()
export class AuthController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(AuthService) private readonly auth: AuthService,
    @Inject(SessionsService) private readonly sessions: SessionsService,
    @Inject(PasswordsService) private readonly passwords: PasswordsService,
    @Inject(RecoveryService) private readonly recovery: RecoveryService,
    @Inject(MeService) private readonly me: MeService,
  ) {}

  @TsRestHandler(authContract)
  @RouteAccessMap(authContract, {
    signUp: 'public',
    signIn: 'public',
    me: 'public',
    signOut: 'public',
    signOutEverywhere: 'any-seat',
    devices: 'signed-in',
    signOutDevice: 'signed-in',
    switchCompany: 'any-seat',
    readHelp: 'public',
    forgot: 'public',
    readReset: 'public',
    reset: 'public',
    recover: 'public',
    changePassword: 'own-password',
    actAs: 'member',
    lookAs: 'member',
    stopActing: 'any-seat',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(authContract, {
      signUp: async ({ body }) => ({
        status: 200,
        body: await this.letIn(req, await this.auth.signUp(body, traceOf(req))),
      }),
      signIn: async ({ body }) => {
        const answer = await this.auth.signIn(body, traceOf(req));
        return 'devices' in answer
          ? { status: 200, body: { kind: 'deviceLimit', devices: answer.devices } }
          : { status: 200, body: { kind: 'signedIn', me: await this.letIn(req, answer) } };
      },
      me: async () => ({ status: 200, body: { me: await this.whoIsThere(req) } }),
      signOut: async () => {
        const signedIn = findSession(req);
        if (signedIn !== null) await this.sessions.end(signedIn);
        clearSessionCookie(responseOf(req));
        return { status: 204, body: undefined };
      },
      signOutEverywhere: async () => {
        await this.sessions.endAll(signedInOf(req));
        clearSessionCookie(responseOf(req));
        return { status: 204, body: undefined };
      },
      devices: async () => ({
        status: 200,
        body: { items: await this.sessions.list(signedInOf(req)) },
      }),
      signOutDevice: async ({ params }) => {
        await this.sessions.endOne(signedInOf(req), params.id);
        return { status: 204, body: undefined };
      },
      switchCompany: async ({ body }) => {
        await this.auth.enterCompany(signedInOf(req), body.companyId);
        return { status: 200, body: await this.meAgain(req) };
      },
      readHelp: async () => ({ status: 200, body: this.passwords.help() }),
      forgot: async ({ body }) => ({
        status: 200,
        body: await this.passwords.forgot(body, traceOf(req)),
      }),
      readReset: async ({ body }) => ({
        status: 200,
        body: { isOpen: await this.passwords.isOpen(body.token) },
      }),
      reset: async ({ body }) => {
        const opened = await this.passwords.reset(body.token, body.password, traceOf(req));
        return { status: 200, body: await this.letIn(req, opened) };
      },
      recover: async ({ body }) => {
        const opened = await this.recovery.use(body, traceOf(req));
        return { status: 200, body: await this.letIn(req, opened) };
      },
      changePassword: async ({ body }) => {
        await this.passwords.change(signedInOf(req), body.current, body.next);
        return { status: 204, body: undefined };
      },
      actAs: async ({ body }) => {
        await this.auth.actAs(signedInOf(req), actorOf(req), body.memberId);
        return { status: 200, body: await this.meAgain(req) };
      },
      lookAs: async ({ body }) => {
        await this.auth.lookAs(signedInOf(req), actorOf(req), body);
        return { status: 200, body: await this.meAgain(req) };
      },
      stopActing: async () => {
        await this.auth.stopActing(signedInOf(req));
        return { status: 200, body: await this.meAgain(req) };
      },
    });
  }

  private letIn(req: Request, { secret, signedIn }: OpenedSession): Promise<Me> {
    setSessionCookie(responseOf(req), secret);
    return this.me.of(signedIn);
  }

  /** A visit renews the cookie too, so it lives as long as the session it names. */
  private async whoIsThere(req: Request): Promise<Me | null> {
    const signedIn = findSession(req);
    const secret = sessionSecretOf(req);
    if (signedIn === null || secret === null) {
      if (secret !== null) clearSessionCookie(responseOf(req));
      return null;
    }
    setSessionCookie(responseOf(req), secret);
    if (signedIn.actor === null && (await this.auth.enterAny(signedIn))) return this.meAgain(req);
    return this.me.of(signedIn);
  }

  private async meAgain(req: Request): Promise<Me> {
    return this.me.of(await this.sessions.reread(sessionSecretOf(req), traceOf(req)));
  }
}
