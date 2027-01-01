import { Controller, Inject, Req } from '@nestjs/common';
import { paymentsContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { actorNameOf } from '@raylinea/server/auth/reader';
import { RouteBillingMap } from '@raylinea/server/auth/route-billing';
import { actOf } from '@raylinea/server/auth/session-context';
import { creationKeyOf } from '@raylinea/server/creation-key';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { projectReaderOf } from './internal/reader';
import { ProjectsPaymentReceiptService } from './projects.payment-receipt.service';
import { ProjectsPaymentsService } from './projects.payments.service';

const RECORD = { capability: 'payments.record_payments' } as const;

/**
 * A project's money: the reads are every member's within the projects whose money they
 * may see — never the crew's; recording and reversing are `F2.M11.record-payments`,
 * waiving `F2.M11.waive-tranche`, sharing a request `F2.M11.send-request-message`.
 */
@Controller()
export class ProjectsPaymentsController {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(ProjectsPaymentsService) private readonly payments: ProjectsPaymentsService,
    @Inject(ProjectsPaymentReceiptService) private readonly receipts: ProjectsPaymentReceiptService,
  ) {}

  @TsRestHandler(paymentsContract)
  @RouteBillingMap(paymentsContract, {
    record: 'sell_and_deliver',
    reverse: 'sell_and_deliver',
    waive: 'sell_and_deliver',
    shared: 'sell_and_deliver',
  })
  @RouteAccessMap(paymentsContract, {
    moneyDue: 'member',
    payments: 'member',
    receipt: 'member',
    receiptPdf: 'member',
    referenceCheck: RECORD,
    record: RECORD,
    reverse: RECORD,
    waive: { capability: 'payments.waive_tranche' },
    shared: { capability: 'payments.send_request_message' },
  })
  handler(@Req() req: Request) {
    const reader = projectReaderOf(req);
    const actor = () => ({ act: actOf(req), name: actorNameOf(req) });
    return tsRestHandler(paymentsContract, {
      moneyDue: async ({ query }) => ({
        status: 200,
        body: await this.payments.moneyDue(reader, query, Date.now()),
      }),
      payments: async ({ params }) => ({
        status: 200,
        body: await this.payments.payments(reader, params.id, Date.now()),
      }),
      receipt: async ({ params }) => ({
        status: 200,
        body: await this.receipts.text(reader, params.id, params.entryId),
      }),
      receiptPdf: async ({ params }) => ({
        status: 200,
        body: await this.receipts.pdf(reader, params.id, params.entryId),
      }),
      referenceCheck: async ({ query }) => ({
        status: 200,
        body: await this.payments.referenceCheck(reader, query.reference),
      }),
      record: async ({ params, body, headers }) => {
        const act = actOf(req);
        const key = creationKeyOf(headers, act.actorUserId, paymentsContract.record, {
          projectId: params.id,
          ...body,
        });
        return {
          status: 201,
          body: await this.payments.record(reader, params.id, body, {
            act,
            name: actorNameOf(req),
            key,
          }),
        };
      },
      reverse: async ({ params, body }) => ({
        status: 200,
        body: await this.payments.reverse(reader, params.id, params.entryId, body.reason, actor()),
      }),
      waive: async ({ params, body }) => ({
        status: 200,
        body: await this.payments.waive(reader, params.id, params.partId, body.reason, actor()),
      }),
      shared: async ({ params }) => ({
        status: 200,
        body: await this.payments.shared(reader, params.id, params.partId, actor()),
      }),
    });
  }
}
