import { HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { EditLead, LeadDetail } from '@raylinea/contracts';
import { minorUnitsOfDecimal } from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { ContractException } from '@raylinea/server/errors/contract-exception';
import { moneyOf } from '@raylinea/server/wire-parts';
import { SettingsService } from '@raylinea/studio-server/settings';
import { CrmEditsRepository } from './crm.edits.repository';

/**
 * Lead edits: each field saves alone as it is answered, per-field last writer
 * wins by the server's apply order, and every applied change is on the timeline.
 */
@Injectable()
export class CrmEditsService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(CrmEditsRepository) private readonly edits: CrmEditsRepository,
    @Inject(SettingsService) private readonly settings: SettingsService,
  ) {}

  async edit(reader: Reader, leadId: string, body: EditLead, act: Act): Promise<LeadDetail> {
    const money = moneyOf((await this.settings.packOf(reader.tenantId)).formats);
    if (body.monthlyBill != null) refuseFinerThanCurrency(body.monthlyBill, money.minorUnitDigits);
    const { capturedAt, ...fields } = body;
    const edited = await this.edits.edit(reader, leadId, fields, new Date(capturedAt), money, act);
    if (edited.outcome === 'not-found') throw new NotFoundException('No such lead.');
    if (edited.outcome === 'closed') {
      throw new ContractException(
        'DOMAIN_RULE_VIOLATION',
        'This lead is closed. Reopen it to change its details.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    return edited.detail;
  }
}

/** A bill finer than the currency's smallest unit is refused on its field, never rounded. */
function refuseFinerThanCurrency(amount: string, digits: number): void {
  try {
    minorUnitsOfDecimal(amount, digits);
  } catch {
    throw new ContractException(
      'DOMAIN_RULE_VIOLATION',
      'The bill has more decimal places than your currency.',
      HttpStatus.UNPROCESSABLE_ENTITY,
      [{ path: 'monthlyBill', issue: `at most ${digits} decimal places` }],
    );
  }
}
