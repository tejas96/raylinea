import { Inject, Injectable } from '@nestjs/common';
import type { QuietHours, SettingSource } from '@raylinea/contracts';
import {
  clockTime,
  clockTimeHhmm,
  marketQuietHours,
  type QuietWindow,
  type TenantQuietHours,
} from '@raylinea/domain';
import { MarketPackService } from '@raylinea/server/market';
import {
  QuietHoursRepository,
  type StoredQuietHours,
} from './company-settings.quiet-hours.repository';

/**
 * When this company's staff are not pushed: its own window, or the market's — the hours outside its
 * lawful calling window, which the pack already declares.
 */
@Injectable()
export class QuietHoursService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(QuietHoursRepository) private readonly stored: QuietHoursRepository,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
  ) {}

  /** The window in force; `source` says whose a reader is looking at, as for every other setting. */
  async read(tenantId: string): Promise<{ source: SettingSource; value: QuietHours }> {
    return this.asWire(await this.stored.read(tenantId));
  }

  /** Never refused: a window may cross midnight, and equal ends mean the tenant keeps none. */
  async save(
    tenantId: string,
    body: QuietHours,
  ): Promise<{ source: SettingSource; value: QuietHours }> {
    return this.asWire(await this.stored.save(tenantId, body));
  }

  /**
   * The window a notification's push is held against, on the company's own clock:
   * the one `read` serves, for a company the caller does not belong to.
   */
  async of(tenantId: string): Promise<TenantQuietHours> {
    const stored = await this.stored.read(tenantId);
    if (stored === null) throw new Error(`no company ${tenantId} to hold a push for`);
    return { window: (await this.inForce(stored)).window, timezone: stored.timezone };
  }

  private async asWire(
    stored: StoredQuietHours | null,
  ): Promise<{ source: SettingSource; value: QuietHours }> {
    // The guard admits a settings route only with a membership: this is a broken guard.
    if (stored === null) throw new Error('a settings route for a company its session cannot see');
    const { source, window } = await this.inForce(stored);
    return {
      source,
      value: { start: clockTimeHhmm(window.start), end: clockTimeHhmm(window.end) },
    };
  }

  /** The company's own window when it keeps one, else its market's default. */
  private async inForce({
    start,
    end,
    marketCode,
  }: StoredQuietHours): Promise<{ source: SettingSource; window: QuietWindow }> {
    if (start !== null && end !== null) {
      /* The column is `time`, so it reads back with seconds a `ClockTime` does not carry. */
      return {
        source: 'tenant',
        window: { start: clockTime(hhmm(start)), end: clockTime(hhmm(end)) },
      };
    }
    const pack = await this.markets.currentPackOf(marketCode);
    return { source: 'platform', window: marketQuietHours(pack.callingRules) };
  }
}

/** A `time` column reads back with seconds; the wire declares `HH:MM` and nothing else. */
function hhmm(stored: string): string {
  const [hours, minutes] = stored.split(':');
  return `${hours}:${minutes}`;
}
