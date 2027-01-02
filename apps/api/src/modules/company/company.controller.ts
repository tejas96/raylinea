import { Controller, Inject, Req } from '@nestjs/common';
import { companyContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { actorOf, signedInOf, traceOf } from '../../common/auth/actor';
import { sessionSecretOf } from '../../common/auth/cookies';
import { MeService, SessionsService } from '../auth/auth.public';
import { CompanyService } from './company.service';
import { CompanyDownloadService } from './company-download.service';

@Controller()
export class CompanyController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyService) private readonly companies: CompanyService,
    @Inject(CompanyDownloadService) private readonly downloads: CompanyDownloadService,
    @Inject(SessionsService) private readonly sessions: SessionsService,
    @Inject(MeService) private readonly me: MeService,
  ) {}

  @TsRestHandler(companyContract)
  @RouteAccessMap(companyContract, {
    create: 'signed-in',
    read: 'member',
    change: { anyOf: ['company.edit', 'company.numbers'] },
    changeMarket: 'owner',
    download: 'owner',
    askDownload: 'owner',
    askDeletion: 'owner',
    cancelDeletion: 'owner',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(companyContract, {
      create: async ({ body }) => {
        await this.companies.create(signedInOf(req), body);
        const signedIn = await this.sessions.reread(sessionSecretOf(req), traceOf(req));
        return { status: 201, body: await this.me.of(signedIn) };
      },
      read: async () => ({ status: 200, body: await this.companies.read(actorOf(req)) }),
      change: async ({ body }) => ({
        status: 200,
        body: await this.companies.change(actorOf(req), body),
      }),
      changeMarket: async ({ body }) => ({
        status: 200,
        body: await this.companies.changeMarket(actorOf(req), body.marketCode),
      }),
      download: async () => ({ status: 200, body: await this.downloads.state(actorOf(req)) }),
      askDownload: async () => ({ status: 200, body: await this.downloads.ask(actorOf(req)) }),
      askDeletion: async ({ body }) => ({
        status: 200,
        body: await this.companies.askDeletion(actorOf(req), body.typedName),
      }),
      cancelDeletion: async () => {
        await this.companies.cancelDeletion(actorOf(req));
        return { status: 204, body: undefined };
      },
    });
  }
}
