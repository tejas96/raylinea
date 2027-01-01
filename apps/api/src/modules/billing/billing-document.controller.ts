import { Controller, Inject, NotFoundException, Req } from '@nestjs/common';
import { billingDocumentContract } from '@raylinea/contracts';
import { RouteAccessMap } from '@raylinea/server/auth/access';
import { tenantIdOf } from '@raylinea/server/auth/session-context';
import { FileDocumentService } from '@raylinea/server/file';
import { fileNames } from '@raylinea/server/file-names';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { BillingDocumentRepository } from './billing-document.repository';

@Controller()
export class BillingDocumentController {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(BillingDocumentRepository) private readonly documents: BillingDocumentRepository,
    @Inject(FileDocumentService) private readonly files: FileDocumentService,
  ) {}

  @TsRestHandler(billingDocumentContract)
  // Invoices are the Owner's and exportable in every billing state: a read,
  // which the billing gate never refuses.
  @RouteAccessMap(billingDocumentContract, {
    documentDownload: { capability: 'billing.view_usage_and_invoices' },
  })
  handler(@Req() req: Request) {
    return tsRestHandler(billingDocumentContract, {
      documentDownload: async ({ params }) => {
        const tenantId = tenantIdOf(req);
        const pdf = await this.documents.pdfOf(tenantId, params.id);
        const name = pdf && (await fileNames())[pdf.kind](pdf.number);
        const signed =
          pdf && (await this.files.signedDownload(tenantId, pdf.fileId, name, Date.now()));
        if (signed === null) throw new NotFoundException();
        return { status: 200, body: signed };
      },
    });
  }
}
