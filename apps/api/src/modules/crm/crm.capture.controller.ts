import { Controller, Inject, Req } from '@nestjs/common';
import { leadCaptureContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { actorNameOf, readerOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf } from '@raylinea/server/auth/session-context';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { CrmCaptureService } from './crm.capture.service';

const ADD_EDIT = { capability: 'crm.add_edit_leads' } as const;

/**
 * Capture: the live check, quick add and the sheet's enquiry answers — each the
 * add-and-edit grant's, since the check is part of capturing. *Keep both* further needs
 * `crm.dedupe_override`, which the service decides. Creating and logging are records
 * (`create_edit_records`), so a halted company is paused from them.
 */
@Controller()
export class CrmCaptureController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(CrmCaptureService) private readonly capture: CrmCaptureService) {}

  @TsRestHandler(leadCaptureContract)
  @RouteBillingMap(leadCaptureContract, {
    create: 'create_edit_records',
    logEnquiry: 'create_edit_records',
    askOwner: 'create_edit_records',
  })
  @RouteAccessMap(leadCaptureContract, {
    match: ADD_EDIT,
    create: ADD_EDIT,
    logEnquiry: ADD_EDIT,
    askOwner: ADD_EDIT,
  })
  handler(@Req() req: Request) {
    return tsRestHandler(leadCaptureContract, {
      match: async ({ query }) => ({
        status: 200,
        body: await this.capture.match(readerOf(req), query.phone),
      }),
      create: async ({ body, headers }) => ({
        status: 201,
        body: await this.capture.create(readerOf(req), body, headers, actOf(req)),
      }),
      logEnquiry: async ({ params, body, headers }) => ({
        status: 201,
        body: await this.capture.logEnquiry(
          readerOf(req),
          actorNameOf(req),
          params.id,
          body,
          headers,
          actOf(req),
        ),
      }),
      askOwner: async ({ params, body, headers }) => ({
        status: 201,
        body: await this.capture.askOwner(
          readerOf(req),
          actorNameOf(req),
          params.id,
          body,
          headers,
          actOf(req),
        ),
      }),
    });
  }
}
