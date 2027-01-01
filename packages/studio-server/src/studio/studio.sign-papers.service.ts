import { Inject, Injectable } from '@nestjs/common';
import {
  type DesignSignKind,
  type FormatPack,
  PAPER_LANGUAGE,
  papersSigned,
} from '@raylinea/domain';
import { NOT_PICTURED } from '@raylinea/domain/studio-kernel';
import { createTranslator } from '@raylinea/i18n';
import type { Act } from '@raylinea/server/auth/session-context';
import { PinoLogger } from 'nestjs-pino';
import type { SignPapers } from './internal/design-signs';
import { drawingsMadeOf } from './internal/drawings-paper';
import type { VersionAsk } from './studio.design-version.repository';
import { StudioDrawingsPaperRepository } from './studio.drawings-paper.repository';
import type { DesignFacts } from './studio.repository';

/** The papers that a sign covers: drawn here before the sign is written, and kept with the version that it is of. */
@Injectable()
export class StudioSignPapersService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioDrawingsPaperRepository) private readonly rows: StudioDrawingsPaperRepository,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {}

  /**
   * `changed`: the design was saved or sent back since the person looked, or its papers are for another stage (`seen`:
   * the newest line on their screen; `shown`: the papers that stood there; `stage`: the line that said what for);
   * `nothing`: it has no paper of this kind. A design that fails to be drawn is not signed.
   */
  async drawnFor(
    tenantId: string,
    sign: {
      readonly kind: DesignSignKind;
      readonly seen: string | null;
      readonly shown: readonly string[] | undefined;
      readonly stage: string | null | undefined;
    },
    {
      design,
      formats,
      ask,
    }: { readonly design: DesignFacts; readonly formats: FormatPack; readonly ask: VersionAsk },
    act: Act,
  ): Promise<SignPapers | 'changed' | 'nothing'> {
    const { kind, shown } = sign;
    const of = await this.rows.versionToSign(tenantId, ask, sign, act);
    if (of === null) return 'changed';
    const { t } = await createTranslator(PAPER_LANGUAGE);
    const { weather, roofs } = ask;
    const drawn = {
      ...{ document: of.document, built: of.built, design, weather, formats, roofs },
      // Only the cover and the customer's page say these, and one sign alone covers neither.
      ...{ yearKwh: 'unread' as const, installer: null },
      set: {
        only: papersSigned(kind, shown),
        signed: [],
        pictured: NOT_PICTURED,
        connection: null,
      },
    };
    try {
      const pages = drawingsMadeOf(t, drawn);
      if (pages.length === 0) return 'nothing';
      const sheetsId = await this.rows.keepSigned(tenantId, { versionId: of.id, pages }, act);
      return { sheetsId, codes: [...new Set(pages.map(({ code }) => code))] };
    } catch (error) {
      const { designId, saved } = ask;
      this.logger.error({ err: error, designId, saved, kind }, 'the papers of a sign are not made');
      throw error;
    }
  }
}
