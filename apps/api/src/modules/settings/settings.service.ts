import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import type {
  BusinessProfileRead,
  BusinessProfileWrite,
  EffectiveSettings as EffectiveSettingsWire,
  Holidays,
  QuietHours,
  SettingSource,
  TaxRegistrations,
} from '@raylinea/contracts';
import {
  type CoverPicture,
  checkTaxRegistration,
  clockTime,
  clockTimeHhmm,
  type EffectiveSettings,
  type MarketPack,
  marketQuietHours,
  packLabel,
  type QuietWindow,
  resolveEffectiveSettings,
  type TrancheTemplate,
  type UiLanguage,
} from '@raylinea/domain';
import type { Act } from '../../common/auth/session-context';
import { ContractException } from '../../common/errors/contract-exception';
import { FileService } from '../file/file.public';
import { MarketPackService } from '../market/market.public';
import type { TenantQuietHours } from '../notification/notification.public';
import { documentDefaultsIn } from './internal/document-defaults';
import { refuseUnlessOwnLogo } from './internal/own-logo';
import { effectiveWire } from './internal/wire';
import { SettingsAdminRepository } from './settings.admin.repository';
import { QuietHoursRepository } from './settings.quiet-hours.repository';
import { SettingsRepository, type TenantSettingsRead } from './settings.repository';

/** The company's settings as a proposal reads them (`forProposals`). */
export interface ProposalSettings {
  readonly inForce: EffectiveSettings;
  readonly pack: MarketPack;
  /** The company's named payment plans, archived ones left out. */
  readonly paymentPlans: readonly TrancheTemplate[];
  readonly coverPicture: CoverPicture | null;
}

/**
 * Tenant settings: the one resolved read, and the
 * writes to the profile, the registrations, the branding and the calendar. Every decision is
 * domain's — what a missing setting means, whether a registration reads as one, which shade
 * carries words — and this orders the reads and writes around them. A per-setting read serves
 * the setting IN FORCE, so a screen edits what a document would print.
 */
@Injectable()
export class SettingsService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(SettingsRepository) private readonly scoped: SettingsRepository,
    @Inject(SettingsAdminRepository) private readonly crossTenant: SettingsAdminRepository,
    @Inject(MarketPackService) private readonly markets: MarketPackService,
    @Inject(QuietHoursRepository) private readonly quiet: QuietHoursRepository,
    @Inject(FileService) private readonly files: FileService,
  ) {}

  /**
   * `reader` words the platform's document defaults — catalog copy, in its reader's language until
   * the tenant saves its own. A read that shows none of them leaves it out, and the
   * company's default language words them.
   */
  async effective(tenantId: string, reader?: UiLanguage): Promise<EffectiveSettingsWire> {
    return effectiveWire(await this.inForce(tenantId, reader));
  }

  /** The identity facts in force, and beside them the bank details typed half way, as stored. */
  async businessProfile(tenantId: string): Promise<BusinessProfileRead> {
    const read = await this.stored(tenantId);
    const { value } = (await this.resolved(read)).companyIdentity;
    return {
      companyName: value.companyName,
      city: value.city,
      segment: value.segment,
      typicalSystemKwp: value.typicalSystemKwp,
      address: value.address,
      postalCode: value.postalCode,
      logoFileId: value.logoFileId,
      bankDetails: value.bankDetails,
      // A half left beside whole details by an api built before the field is never answered.
      bankDetailsTyped: value.bankDetails === null ? read.bankDetailsTyped : null,
    };
  }

  async saveBusinessProfile(
    tenantId: string,
    body: BusinessProfileWrite,
    act: Act,
  ): Promise<BusinessProfileRead> {
    await refuseUnlessOwnLogo(this.files, tenantId, body.logoFileId);
    return this.crossTenant.saveProfile(tenantId, body, act);
  }

  async taxRegistrations(tenantId: string): Promise<TaxRegistrations> {
    return { registrations: [...(await this.inForce(tenantId)).taxRegistrations.value] };
  }

  /**
   * Each registration checked against the tenant market's format before anything is written:
   * a malformed one is refused with the market's own format sentence, in the
   * reader's language, on the field that holds it.
   */
  async saveTaxRegistrations(
    tenantId: string,
    body: TaxRegistrations,
    act: Act,
    language: UiLanguage,
  ): Promise<TaxRegistrations> {
    const pack = await this.packOf(tenantId);
    body.registrations.forEach((registration, index) => {
      const check = checkTaxRegistration(
        pack.tax,
        registration.registrationType,
        registration.value,
      );
      if (check.ok) return;
      if (check.reason === 'unknown_type') {
        throw new ContractException(
          'DOMAIN_RULE_VIOLATION',
          'This market has no registration of that type.',
          HttpStatus.UNPROCESSABLE_ENTITY,
          [{ path: `registrations.${index}.registrationType`, issue: 'not a type of this market' }],
        );
      }
      throw new ContractException(
        'TAX_REGISTRATION_MALFORMED',
        'That does not read as a registration of this type.',
        HttpStatus.UNPROCESSABLE_ENTITY,
        [{ path: `registrations.${index}.value`, issue: packLabel(check.format, language) }],
      );
    });
    const saved = await this.scoped.replaceTaxRegistrations(tenantId, body.registrations, act);
    return { registrations: [...saved] };
  }

  async holidays(tenantId: string): Promise<Holidays> {
    const read = await this.scoped.everything(tenantId);
    if (read === null) throw notVisible();
    return { holidays: [...read.settings.holidays] };
  }

  async saveHolidays(tenantId: string, body: Holidays, act: Act): Promise<Holidays> {
    return { holidays: [...(await this.scoped.replaceHolidays(tenantId, body.holidays, act))] };
  }

  /**
   * What a proposal reads of the company: the settings in force in the
   * reader's words, its named payment plans, the picture new covers start with, and the pack — one
   * read, so a draft, its checklist and its document cannot resolve a setting two ways.
   */
  async forProposals(tenantId: string, reader?: UiLanguage): Promise<ProposalSettings> {
    const read = await this.stored(tenantId);
    const [inForce, pack] = await Promise.all([
      this.resolved(read, reader),
      this.markets.currentPackOf(read.tenant.marketCode),
    ]);
    return {
      inForce,
      pack,
      paymentPlans: read.settings.trancheTemplates.filter((template) => !template.archived),
      coverPicture: read.coverPicture,
    };
  }

  /** Every setting resolved for this tenant — one read, one rule. */
  private async inForce(tenantId: string, reader?: UiLanguage): Promise<EffectiveSettings> {
    return this.resolved(await this.stored(tenantId), reader);
  }

  private async stored(tenantId: string): Promise<TenantSettingsRead> {
    const read = await this.scoped.everything(tenantId);
    if (read === null) throw notVisible();
    return read;
  }

  private async resolved(
    read: TenantSettingsRead,
    reader: UiLanguage = read.tenant.defaultLanguage,
  ): Promise<EffectiveSettings> {
    const { marketCode, ...tenant } = read.tenant;
    const [pack, defaults] = await Promise.all([
      this.markets.currentPackOf(marketCode),
      documentDefaultsIn(reader),
    ]);
    return resolveEffectiveSettings({
      formats: pack.formats,
      tenant,
      settings: read.settings,
      promptPoints: read.promptPoints,
      defaults,
    });
  }

  /**
   * The window in force: this company's own, or the market's — the hours outside its
   * lawful calling window, which the pack already declares. `platform` says which a reader is
   * looking at, exactly as every other resolved setting does.
   */
  async quietHours(tenantId: string): Promise<{ source: SettingSource; value: QuietHours }> {
    const stored = await this.quiet.read(tenantId);
    return this.resolvedWindow(tenantId, stored);
  }

  /** Never refused: a window may cross midnight, and equal ends mean the tenant keeps none. */
  async saveQuietHours(
    tenantId: string,
    body: QuietHours,
  ): Promise<{ source: SettingSource; value: QuietHours }> {
    return this.resolvedWindow(tenantId, await this.quiet.save(tenantId, body));
  }

  /**
   * The window a notification's push is held against, on the company's own clock:
   * the one `quietHours` serves, read for a company the caller does not belong to.
   */
  async quietHoursOf(tenantId: string): Promise<TenantQuietHours> {
    const own = await this.scoped.tenant(tenantId);
    if (own === null) throw new Error(`no company ${tenantId} to hold a push for`);
    const { window } = await this.windowInForce(own.marketCode, await this.quiet.read(tenantId));
    return { window, timezone: own.timezone };
  }

  private async resolvedWindow(
    tenantId: string,
    stored: { start: string | null; end: string | null },
  ): Promise<{ source: SettingSource; value: QuietHours }> {
    const own = await this.scoped.tenant(tenantId);
    if (own === null) throw notVisible();
    const { source, window } = await this.windowInForce(own.marketCode, stored);
    return {
      source,
      value: { start: clockTimeHhmm(window.start), end: clockTimeHhmm(window.end) },
    };
  }

  /** The company's own window when it keeps one, else its market's default. */
  private async windowInForce(
    marketCode: string,
    stored: { start: string | null; end: string | null },
  ): Promise<{ source: SettingSource; window: QuietWindow }> {
    if (stored.start !== null && stored.end !== null) {
      /* The column is `time`, so it reads back with seconds a `ClockTime` does not carry. */
      return {
        source: 'tenant',
        window: { start: clockTime(hhmm(stored.start)), end: clockTime(hhmm(stored.end)) },
      };
    }
    const pack = await this.markets.currentPackOf(marketCode);
    return { source: 'platform', window: marketQuietHours(pack.callingRules) };
  }

  /** The pack of the tenant's market, as the settings reads and the tranche preview read it. */
  async packOf(tenantId: string): Promise<MarketPack> {
    const own = await this.scoped.tenant(tenantId);
    if (own === null) throw notVisible();
    return this.markets.currentPackOf(own.marketCode);
  }
}

/** The guard admits a settings route only with a membership, so an invisible tenant is a broken guard, not a status to answer. */
function notVisible(): Error {
  return new Error('the guard admitted a settings route for a company its session cannot see');
}

/** A `time` column reads back with seconds; the wire declares `HH:MM` and nothing else. */
function hhmm(stored: string): string {
  const [hours, minutes] = stored.split(':');
  return `${hours}:${minutes}`;
}
