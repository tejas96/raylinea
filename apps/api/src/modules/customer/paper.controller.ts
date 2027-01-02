import { Controller, Inject, Req } from '@nestjs/common';
import { dataRequestContract, paperContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, actorOf, CurrentActor, traceOf } from '../../common/auth/actor';
import { responseOf } from '../../common/auth/cookies';
import { DataRequestService } from './data-request.service';
import { PaperService } from './paper.service';
import { PaperLinkService } from './paper-link.service';

const SEES = { page: 'leads' } as const;
const DELETES = { page: 'leads', right: 'lead.delete' } as const;

@Controller()
export class PaperController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(PaperService) private readonly papers: PaperService,
    @Inject(PaperLinkService) private readonly links: PaperLinkService,
    @Inject(DataRequestService) private readonly requests: DataRequestService,
  ) {}

  @TsRestHandler(paperContract)
  @RouteAccessMap(paperContract, {
    list: SEES,
    ask: SEES,
    addFiles: SEES,
    check: SEES,
    removeFile: SEES,
    // A customer has nothing but the secret of the link.
    openLink: 'public',
    sendByLink: 'public',
    confirmByLink: 'public',
  })
  handler(@Req() req: Request) {
    return tsRestHandler(paperContract, {
      list: async ({ params }) => ({
        status: 200,
        body: { items: await this.papers.list(actorOf(req), params.id) },
      }),
      ask: async ({ params, body }) => ({
        status: 200,
        body: await this.papers.ask(actorOf(req), params.id, body),
      }),
      addFiles: async ({ params, body }) => ({
        status: 200,
        body: { items: await this.papers.addFiles(actorOf(req), params.id, body) },
      }),
      check: async ({ params, body }) => ({
        status: 200,
        body: { items: await this.papers.setChecked(actorOf(req), params.id, body.isChecked) },
      }),
      removeFile: async ({ params }) => ({
        status: 200,
        body: { items: await this.papers.removeFile(actorOf(req), params.id, params.fileId) },
      }),
      openLink: async ({ body }) => ({ status: 200, body: await this.links.open(body.secret) }),
      sendByLink: async ({ body }) => ({
        status: 201,
        body: await this.links.send(body, traceOf(req)),
      }),
      confirmByLink: async ({ body }) => {
        await this.links.confirm(body, traceOf(req));
        return { status: 204, body: undefined };
      },
    });
  }

  @TsRestHandler(dataRequestContract)
  @RouteAccessMap(dataRequestContract, {
    list: DELETES,
    ask: SEES,
    change: DELETES,
    kept: DELETES,
    take: DELETES,
    clear: DELETES,
  })
  data(@CurrentActor() actor: Actor, @Req() req: Request) {
    return tsRestHandler(dataRequestContract, {
      list: async ({ query }) => ({
        status: 200,
        body: { items: await this.requests.list(actor, query) },
      }),
      ask: async ({ params, body }) => ({
        status: 200,
        body: { items: await this.requests.ask(actor, params.id, body) },
      }),
      change: async ({ params, body }) => ({
        status: 200,
        body: { items: await this.requests.change(actor, params.id, body) },
      }),
      kept: async ({ params }) => ({
        status: 200,
        body: await this.requests.kept(actor, params.id),
      }),
      take: async ({ params }) => {
        const { name, json } = await this.requests.take(actor, params.id);
        responseOf(req).attachment(name);
        return { status: 200, body: json };
      },
      clear: async ({ params, body }) => {
        await this.requests.clear(actor, params.id, body.name);
        return { status: 204, body: undefined };
      },
    });
  }
}
