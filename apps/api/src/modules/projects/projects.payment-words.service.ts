import { Inject, Injectable } from '@nestjs/common';
import { formatMoneyPlainly } from '@raylinea/domain';
import { paymentDueNotice } from '@raylinea/i18n';
import { SettingsService } from '@raylinea/studio-server/settings';
import { QuietHoursService } from '../company-settings/company-settings.public';
import { renderedInEveryLanguage } from '../notification/notification.public';
import type { PaymentNoticeWords } from './projects.payment-notices.repository';

/**
 * The words and the money format every money notice of one company is written with — its
 * market's currency and grouping, its quiet hours — gathered before a transaction opens.
 */
@Injectable()
export class ProjectsPaymentWordsService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(QuietHoursService) private readonly quiet: QuietHoursService,
  ) {}

  async wordsOf(tenantId: string): Promise<PaymentNoticeWords> {
    const [pack, quietHours] = await Promise.all([
      this.settings.packOf(tenantId),
      this.quiet.of(tenantId),
    ]);
    const formats = pack.formats;
    return {
      due: (name, part, amount) =>
        renderedInEveryLanguage((t) => paymentDueNotice(t, { name, part, amount })),
      amountOf: (decimal) => formatMoneyPlainly(formats, decimal),
      format: {
        currency: formats.currency,
        digits: formats.minorUnitDigits,
        timeZone: quietHours.timezone,
      },
      quietHours,
    };
  }
}
