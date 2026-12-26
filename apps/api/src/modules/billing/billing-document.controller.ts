import { Controller, Inject, NotFoundException, Req } from '@nestjs/common';
import { billingDocumentContract } from '@raylinea/contracts';
import { TsRestHandler, tsRestHandler } from '@ts-rest/nest';
import type { Request } from 'express';
import { RouteAccessMap } from '../../common/auth/access';
import { tenantIdOf } from '../../common/auth/session-context';
import { fileNames } from '../../common/file-names';
import { FileDocumentService } from '../file/file.public';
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
