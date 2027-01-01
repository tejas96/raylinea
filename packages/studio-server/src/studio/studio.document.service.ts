import { HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  DESIGN_EDIT_TURN_HELD,
  DESIGN_SAVED_FIRST,
  type DesignDocumentWire,
  designSaveConflictEnvelope,
  type EditTurnWire,
  type SaveDocument,
  type SavedDocument,
  type SkyGroundWire,
  type SkyPictureQuery,
  type SkyPictureWire,
  studioDocumentSchema,
} from '@raylinea/contracts';
import { EMPTY_STUDIO_DOCUMENT, type GroundPoint, type StudioDocument } from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { refusalWithFacts } from '@raylinea/server/errors/contract-exception';
import { memberRefOf } from '@raylinea/server/wire-parts';
import { PinoLogger } from 'nestjs-pino';
import { refusedAct } from './internal/design-wire';
import { PerMinuteCap } from './internal/per-minute-cap';
import { SKY_GROUND_SOURCE, type SkyGroundSource } from './internal/sky-ground-source';
import {
  SKY_PICTURE_SOURCE,
  type SkyPictureSource,
  type SourcePiece,
} from './internal/sky-picture-source';
import { StudioBomItemsRepository } from './studio.bom-items.repository';
import {
  type DocumentEditor,
  type DocumentMember,
  StudioDocumentRepository,
} from './studio.document.repository';
import { StudioEnergyStartRepository } from './studio.energy-start.repository';
import { StudioRepository } from './studio.repository';
import { StudioSiteSources } from './studio.site-sources.service';

const memberOf = (member: DocumentMember) => memberRefOf(member.userId, member.name);

/** A piece of picture as it travels: the image itself, and the ground it covers. */
const wirePiece = ({ bytes, mediaType, ...ground }: SourcePiece) => ({
  image: `data:${mediaType};base64,${bytes.toString('base64')}`,
  ...ground,
});

/**
 * The openings a person may ask the site's ground for in a minute — the ground plan and the sky
 * picture share it. Each is billable at the provider, so a reload loop is capped: past it the
 * studio opens on its grid and says the picture did not load.
 */
const PICTURES_PER_MINUTE = 12;

/** Whose turn it is, as the reader sees it; a turn that ran out is no one's. */
function turnOf(editor: DocumentEditor | null, reader: Reader, now: number): EditTurnWire {
  if (editor === null || editor.until.getTime() <= now) return null;
  const member = memberOf(editor);
  return member === null ? null : { editor: member, mine: editor.userId === reader.actorId };
}

/**
 * The design document: read by whoever may read the design, saved whole by
 * the one editor whose turn it is, and the ground its studio opens on — the ground plan, whose
 * pictures the browser loads from Google, or the sky picture fetched for one opening — never
 * stored by us.
 */
@Injectable()
export class StudioDocumentService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(StudioDocumentRepository) private readonly documents: StudioDocumentRepository,
    @Inject(StudioRepository) private readonly designs: StudioRepository,
    @Inject(StudioBomItemsRepository) private readonly items: StudioBomItemsRepository,
    @Inject(StudioEnergyStartRepository) private readonly starts: StudioEnergyStartRepository,
    @Inject(SKY_PICTURE_SOURCE) private readonly pictures: SkyPictureSource,
    @Inject(SKY_GROUND_SOURCE) private readonly grounds: SkyGroundSource,
    @Inject(StudioSiteSources) private readonly siteSources: StudioSiteSources,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(StudioDocumentService.name);
  }

  private readonly fetches = new PerMinuteCap(PICTURES_PER_MINUTE);

  async documentOf(reader: Reader, designId: string): Promise<DesignDocumentWire> {
    const row = await this.documents.documentOf(reader, designId);
    if (row === undefined) throw new NotFoundException('No such design.');
    // Nobody has drawn in it: it is new, and has what the company gives every new design.
    const given = row === null || row.version === 0 ? await this.givenTo(reader.tenantId) : {};
    if (row === null) {
      return {
        // The wire's lists are its own: the shared empty document's are never handed out.
        document: studioDocumentSchema.parse({ ...EMPTY_STUDIO_DOCUMENT, ...given }),
        version: 0,
        savedAt: null,
        savedBy: null,
        editTurn: null,
      };
    }
    return {
      document: { ...studioDocumentSchema.parse(row.body), ...given },
      version: row.version,
      savedAt: row.savedAt?.toISOString() ?? null,
      savedBy: row.savedBy === null ? null : memberOf(row.savedBy),
      editTurn: turnOf(row.editor, reader, Date.now()),
    };
  }

  /** What a company gives every new design: its own items in the BOM, and the losses it counts with. */
  private async givenTo(tenantId: string): Promise<Pick<StudioDocument, 'bom' | 'energy'>> {
    const [own, losses] = await Promise.all([
      this.items.every(tenantId),
      this.starts.losses(tenantId),
    ]);
    return {
      ...(own.length === 0 ? {} : { bom: { own } }),
      ...(Object.keys(losses).length === 0 ? {} : { energy: { losses } }),
    };
  }

  async save(
    reader: Reader,
    designId: string,
    body: SaveDocument,
    act: Act,
  ): Promise<SavedDocument> {
    const outcome = await this.documents.save(reader, designId, body, act);
    switch (outcome.outcome) {
      case 'not-found':
        throw new NotFoundException('No such design.');
      case 'refused':
        throw refusedAct(outcome.refusal);
      case 'held': {
        const editor = memberOf(outcome.editor);
        if (editor === null) throw new Error('a held turn names no editor');
        throw refusalWithFacts(designSaveConflictEnvelope, HttpStatus.CONFLICT, {
          code: DESIGN_EDIT_TURN_HELD,
          message: 'Another person is editing this design.',
          facts: { editor },
        });
      }
      case 'saved-first':
        throw refusalWithFacts(designSaveConflictEnvelope, HttpStatus.CONFLICT, {
          code: DESIGN_SAVED_FIRST,
          message: 'Someone saved this design after you opened it.',
          facts: {
            version: outcome.version,
            savedAt: outcome.savedAt.toISOString(),
            savedBy: outcome.savedBy === null ? null : memberOf(outcome.savedBy),
            byThisOpening: outcome.byThisOpening,
          },
        });
      default:
        return { version: outcome.version, savedAt: outcome.savedAt.toISOString() };
    }
  }

  async takeTurn(reader: Reader, designId: string, act: Act): Promise<EditTurnWire> {
    const holder = await this.documents.takeTurn(reader, designId, act);
    if (holder === undefined) throw new NotFoundException('No such design.');
    if (holder === 'closed') throw refusedAct('host_closed');
    return turnOf(holder, reader, act.now);
  }

  async giveTurn(reader: Reader, designId: string, act: Act): Promise<void> {
    if (!(await this.documents.giveTurn(reader, designId, act))) {
      throw new NotFoundException('No such design.');
    }
  }

  /**
   * The ground plan of the design's site (the owner's plan of 11 Dec 2026), sized by
   * the design's mount. A provider that does not answer is a state, never an error page: the studio
   * falls back to the sky picture route.
   */
  async skyGround(reader: Reader, designId: string): Promise<SkyGroundWire> {
    const facts = await this.designs.factsOf(reader, designId);
    if (facts === null) throw new NotFoundException('No such design.');
    const pin = facts.site.pin;
    if (pin === null) return { kind: 'none', gap: 'not_covered' };
    if (!this.grounds.setUp) return { kind: 'none', gap: 'not_set_up' };
    const now = Date.now();
    if (!this.fetches.take(reader.actorId, now)) {
      this.logger.warn({ designId }, 'the sky picture cap was reached for a person');
      return { kind: 'none', gap: 'not_answered' };
    }
    try {
      return (
        (await this.grounds.groundAt(pin, facts.design.mount, now)) ?? {
          kind: 'none',
          gap: 'not_covered',
        }
      );
    } catch (error) {
      // The message alone: a request to the provider can carry its key, which is never logged.
      const reason = error instanceof Error ? error.message : 'unknown';
      this.logger.warn({ reason }, 'the ground plan source did not answer');
      return { kind: 'none', gap: 'not_answered' };
    }
  }

  /**
   * The sky picture of the design's site, asked of the provider now. A provider that does not
   * answer is a state the studio draws — it opens on its grid and says why — never an error page.
   */
  async skyPicture(
    reader: Reader,
    designId: string,
    view?: SkyPictureQuery['view'],
  ): Promise<SkyPictureWire> {
    const facts = await this.designs.factsOf(reader, designId);
    if (facts === null) throw new NotFoundException('No such design.');
    const pin = facts.site.pin;
    if (pin === null) return { kind: 'none', gap: 'not_covered' };
    // Google's straight-down picture comes from the site's kept height data: no new call.
    if (view === 'straight_down') {
      return this.siteSources.straightDownAt(pin, Date.now(), await this.roofsOf(reader, designId));
    }
    if (!this.pictures.setUp) return { kind: 'none', gap: 'not_set_up' };
    if (!this.fetches.take(reader.actorId, Date.now())) {
      this.logger.warn({ designId }, 'the sky picture cap was reached for a person');
      return { kind: 'none', gap: 'not_answered' };
    }
    try {
      const picture = await this.pictures.pictureAt(pin);
      if (picture === null) return { kind: 'none', gap: 'not_covered' };
      return {
        kind: 'picture',
        source: picture.source,
        credit: picture.credit,
        metresPerPixel: picture.metresPerPixel,
        takenOn: picture.takenOn,
        pieces: picture.pieces.map(wirePiece),
        around: picture.around.map(wirePiece),
        ...(picture.aroundMetresPerPixel === null
          ? {}
          : { aroundMetresPerPixel: picture.aroundMetresPerPixel }),
      };
    } catch (error) {
      // The message alone: a request to the provider can carry its key, which is never logged.
      const reason = error instanceof Error ? error.message : 'unknown';
      this.logger.warn({ reason }, 'the sky picture source did not answer');
      return { kind: 'none', gap: 'not_answered' };
    }
  }

  /**
   * Every roof's corners as stored: the straight-down picture reaches past them. A roof that stands
   * on another lies inside it, so it never widens the picture.
   */
  private async roofsOf(reader: Reader, designId: string): Promise<GroundPoint[][]> {
    const row = await this.documents.documentOf(reader, designId);
    if (row === null || row === undefined) return [];
    return studioDocumentSchema.parse(row.body).roofs.map((roof) => [...roof.corners]);
  }
}
