import { Controller, Inject, Req } from '@nestjs/common';
import { leadImportContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { type Actor, CurrentActor } from '../../common/auth/actor';
import { responseOf } from '../../common/auth/cookies';
import { LeadImportService } from './lead-import.service';

const IMPORTS = { page: 'leads', right: 'lead.import' } as const;

@Controller()
export class LeadImportController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(LeadImportService) private readonly imports: LeadImportService) {}

  @TsRestHandler(leadImportContract)
  @RouteAccessMap(leadImportContract, {
    list: IMPORTS,
    columns: IMPORTS,
    template: IMPORTS,
    create: IMPORTS,
    read: IMPORTS,
    rows: IMPORTS,
    change: IMPORTS,
    save: IMPORTS,
    undo: IMPORTS,
    report: IMPORTS,
  })
  handler(@CurrentActor() actor: Actor, @Req() req: Request) {
    return tsRestHandler(leadImportContract, {
      list: async ({ query }) => ({ status: 200, body: await this.imports.list(actor, query) }),
      columns: async () => ({ status: 200, body: { items: await this.imports.columns(actor) } }),
      template: async () => {
        const { name, csv } = await this.imports.template(actor);
        responseOf(req).attachment(name);
        return { status: 200, body: csv };
      },
      create: async ({ body }) => ({
        status: 201,
        body: await this.imports.create(actor, body.fileId),
      }),
      read: async ({ params }) => ({
        status: 200,
        body: await this.imports.read(actor, params.id),
      }),
      rows: async ({ params, query }) => ({
        status: 200,
        body: await this.imports.rows(actor, params.id, query),
      }),
      change: async ({ params, body }) => ({
        status: 200,
        body: await this.imports.change(actor, params.id, body),
      }),
      save: async ({ params }) => ({
        status: 200,
        body: await this.imports.save(actor, params.id),
      }),
      undo: async ({ params }) => ({
        status: 200,
        body: await this.imports.undo(actor, params.id),
      }),
      report: async ({ params }) => {
        const { name, csv } = await this.imports.report(actor, params.id);
        responseOf(req).attachment(name);
        return { status: 200, body: csv };
      },
    });
  }
}
