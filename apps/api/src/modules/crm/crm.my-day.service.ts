import { Inject, Injectable } from '@nestjs/common';
import type { MyDay } from '@raylinea/contracts';
import { type Reader } from '@raylinea/server/auth/reader';
import { moneyOf } from '@raylinea/server/wire-parts';
import { SettingsService } from '@raylinea/studio-server/settings';
import { CrmMyDayRepository } from './crm.my-day.repository';

/** My Day: the reader's open tasks, read in the tenant's currency and on its clock. */
@Injectable()
export class CrmMyDayService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(CrmMyDayRepository) private readonly myDay: CrmMyDayRepository,
    @Inject(SettingsService) private readonly settings: SettingsService,
  ) {}

  async read(reader: Reader, now: number): Promise<MyDay> {
    const money = moneyOf((await this.settings.packOf(reader.tenantId)).formats);
    const read = await this.myDay.read(reader, now, money);
    return { ...read, currencyCode: money.currencyCode };
  }
}
