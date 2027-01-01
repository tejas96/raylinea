import { Controller, Inject, Req } from '@nestjs/common';
import { leadCallsContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { CrmCallsService } from './crm.calls.service';

const ADD_EDIT = { capability: 'crm.add_edit_leads' } as const;

/** Log activity on a lead: the add-and-edit grant's, each a record in the matrix. */
@Controller()
export class CrmCallsController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(CrmCallsService) private readonly calls: CrmCallsService) {}

  @TsRestHandler(leadCallsContract)
  @RouteBillingMap(leadCallsContract, {
    logCall: 'create_edit_records',
    addNote: 'create_edit_records',
  })
  @RouteAccessMap(leadCallsContract, { logCall: ADD_EDIT, addNote: ADD_EDIT })
  handler(@Req() req: Request) {
    return tsRestHandler(leadCallsContract, {
      logCall: async ({ params, body, headers }) => ({
        status: 201,
        body: await this.calls.logCall(readerOf(req), params.id, body, headers, actOf(req)),
      }),
      addNote: async ({ params, body, headers }) => ({
        status: 201,
        body: await this.calls.addNote(readerOf(req), params.id, body, headers, actOf(req)),
      }),
    });
  }
}
