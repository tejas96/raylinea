import { Module } from '@nestjs/common';
import { FileModule } from '@raylinea/server/file';
import { MarketModule } from '@raylinea/server/market';
import { BillingDocumentController } from './billing-document.controller';
import { BillingDocumentRepository } from './billing-document.repository';
import { InvoiceDocumentActivityRegistration } from './invoice-document.activities';
import { InvoiceDocumentAdminRepository } from './invoice-document.admin.repository';
import { InvoiceDocumentService } from './invoice-document.service';

/**
 * The invoice and credit note PDFs, and the route that signs one for the
 * Owner. A module of its own beside `BillingModule`, not inside it: who asks
 * billing for a limit needs no file store. Nothing but `AppModule` imports this one; the invoice's
 * issue hands it the work through an outbox event.
 */
@Module({
  imports: [FileModule, MarketModule],
  controllers: [BillingDocumentController],
  providers: [
    BillingDocumentRepository,
    InvoiceDocumentService,
    InvoiceDocumentAdminRepository,
    InvoiceDocumentActivityRegistration,
  ],
})
export class InvoiceDocumentModule {}
