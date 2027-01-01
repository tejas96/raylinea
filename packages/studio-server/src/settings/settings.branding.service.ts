import { Inject, Injectable } from '@nestjs/common';
import type { BrandingRead, BrandingSave } from '@raylinea/contracts';
import { compliantShades } from '@raylinea/domain';
import type { Act } from '@raylinea/server/auth/session-context';
import { FileService } from '@raylinea/server/file';
import { refuseUnlessOwnLogo } from './internal/own-logo';
import { lastSaveWire } from './internal/wire';
import { SettingsBrandingRepository } from './settings.branding.repository';
import { SettingsService } from './settings.service';

/**
 * The Branding page: the branding in force with its derived shades, the
 * profile's logo beside it, and who saved it last — and the one save that writes all three. The
 * colour is never refused; it is stored as the derivation normalises it, and the shades
 * are derived on every read, never stored.
 */
@Injectable()
export class SettingsBrandingService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(SettingsBrandingRepository) private readonly rows: SettingsBrandingRepository,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(FileService) private readonly files: FileService,
  ) {}

  async read(tenantId: string): Promise<BrandingRead> {
    const [{ branding }, { logoFileId, changed }] = await Promise.all([
      this.settings.effective(tenantId),
      this.rows.facts(tenantId),
    ]);
    return {
      ...branding.value,
      logoFileId,
      changed: lastSaveWire(changed),
    };
  }

  /** A logo that is not this company's stored image is refused at its field before anything is written. */
  async save(tenantId: string, body: BrandingSave, act: Act): Promise<BrandingRead> {
    await refuseUnlessOwnLogo(this.files, tenantId, body.logoFileId);
    const brandColour = body.brandColour === null ? null : compliantShades(body.brandColour).brand;
    await this.rows.save(
      tenantId,
      { brandColour, letterhead: body.letterhead, logoFileId: body.logoFileId },
      act,
    );
    return this.read(tenantId);
  }
}
