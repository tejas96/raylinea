import { Controller, Inject, Req } from '@nestjs/common';
import { type Me, teamContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { actorOf, findSignedIn, signedInOf, traceOf } from '../../common/auth/actor';
import { responseOf, sessionSecretOf, setSessionCookie } from '../../common/auth/cookies';
import { MeService, SessionsService } from '../auth/auth.public';
import { InvitationService } from './invitation.service';
import { TeamService } from './team.service';

@Controller()
export class TeamController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(TeamService) private readonly team: TeamService,
    @Inject(InvitationService) private readonly invites: InvitationService,
    @Inject(SessionsService) private readonly sessions: SessionsService,
    @Inject(MeService) private readonly me: MeService,
  ) {}

  @TsRestHandler(teamContract)
  @RouteAccessMap(teamContract, {
    // Every list of records shows people and lets one be chosen.
    list: 'member',
    read: 'member',
    giveRole: 'team.manage',
    work: 'team.manage',
    switchOff: 'team.manage',
    switchOn: 'team.manage',
    makeResetLink: 'team.manage',
    devices: 'team.manage',
    signOut: 'team.manage',
    signOutDevice: 'team.manage',
    handOverOwnership: 'owner',
    invitations: 'team.manage',
    invite: 'team.manage',
    renewInvitation: 'team.manage',
    revokeInvitation: 'team.manage',
    readInvitation: 'public',
    acceptInvitation: 'public',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(teamContract, {
      list: async ({ query }) => ({
        status: 200,
        body: await this.team.list(actorOf(req), query),
      }),
      read: async ({ params }) => ({
        status: 200,
        body: await this.team.read(actorOf(req), params.id),
      }),
      giveRole: async ({ params, body }) => ({
        status: 200,
        body: await this.team.giveRole(actorOf(req), params.id, body.roleId, body.version),
      }),
      work: async ({ params }) => ({
        status: 200,
        body: { items: await this.team.work(actorOf(req), params.id) },
      }),
      switchOff: async ({ params, body }) => ({
        status: 200,
        body: await this.team.switchOff(actorOf(req), params.id, body.handOverToId),
      }),
      switchOn: async ({ params }) => ({
        status: 200,
        body: await this.team.switchOn(actorOf(req), params.id),
      }),
      makeResetLink: async ({ params }) => ({
        status: 200,
        body: await this.team.makeResetLink(actorOf(req), params.id),
      }),
      devices: async ({ params }) => ({
        status: 200,
        body: { items: await this.team.devices(actorOf(req), params.id) },
      }),
      signOut: async ({ params }) => {
        await this.team.signOut(actorOf(req), params.id);
        return { status: 204, body: undefined };
      },
      signOutDevice: async ({ params }) => {
        await this.team.signOut(actorOf(req), params.id, params.deviceId);
        return { status: 204, body: undefined };
      },
      handOverOwnership: async ({ body }) => {
        await this.team.handOver(signedInOf(req), actorOf(req), body.memberId, body.password);
        return { status: 200, body: await this.meAgain(req) };
      },
      invitations: async () => ({
        status: 200,
        body: { items: await this.invites.list(actorOf(req)) },
      }),
      invite: async ({ body }) => ({
        status: 200,
        body: await this.invites.invite(actorOf(req), body),
      }),
      renewInvitation: async ({ params }) => ({
        status: 200,
        body: await this.invites.renew(actorOf(req), params.id),
      }),
      revokeInvitation: async ({ params }) => {
        await this.invites.revoke(actorOf(req), params.id);
        return { status: 204, body: undefined };
      },
      readInvitation: async ({ body }) => ({
        status: 200,
        body: await this.invites.open(body.token, findSignedIn(req)),
      }),
      acceptInvitation: async ({ body }) => {
        const secret = await this.invites.accept(body, findSignedIn(req), traceOf(req));
        if (secret !== null) setSessionCookie(responseOf(req), secret);
        return { status: 200, body: await this.meAgain(req, secret) };
      },
    });
  }

  private async meAgain(req: Request, secret: string | null = null): Promise<Me> {
    const signedIn = await this.sessions.reread(secret ?? sessionSecretOf(req), traceOf(req));
    return this.me.of(signedIn);
  }
}
