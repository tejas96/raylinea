import { createHash } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  type DrawingsPaperContent,
  designSignSaidSchema,
  drawingPageSchema,
  type PaperSigns,
  studioDocumentSchema,
} from '@raylinea/contracts';
import {
  type DbTransaction,
  designSign,
  designVersionDrawings,
  type TenantPool,
} from '@raylinea/db/studio';
import {
  DESIGN_SIGN_KINDS,
  type DesignSignKind,
  DRAWING_CODES,
  type DrawingCode,
  type DrawingPage,
  type DrawingReader,
  papersOfSign,
  type RoofFacts,
  type StudioDocument,
  signsAwaited,
  waitsForSigns,
} from '@raylinea/domain';
import type { Act } from '@raylinea/server/auth/session-context';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { isSentBackSince, paperSignsOf } from './internal/design-signs';
import { lockedDesign } from './studio.design-read.repository';
import { newestLinesIn, type SignsNow, signsNowIn } from './studio.design-sign-log.repository';
import { type StageDrawn, stageDrawnIn, stageLineIn } from './studio.design-stage.repository';
import { type FrozenVersion, type VersionAsk, versionIn } from './studio.design-version.repository';
import { viewsKeptIn } from './studio.design-views.repository';
import { documentRowOf } from './studio.document.repository';
import { paperKeptIn, type StoredPaper } from './studio.paper.repository';

const pagesSchema = z.array(drawingPageSchema);

/** The version that a paper is of. */
export interface VersionToSign extends FrozenVersion {
  /**
   * The design as it is saved, not as its version has it: a version stays the same where a person only said that a
   * height is right, and the sheets say whether one did.
   */
  readonly document: StudioDocument;
}

/** The same for its drawings: with what they say they are. */
export type VersionStaged = VersionToSign & StageDrawn;

/** The same for a set of them: with who signed that moment. */
export type VersionToDraw = VersionStaged & {
  readonly signs: PaperSigns;
  /** The sheets that the paper asks for and that the signs which count name, as they were signed. */
  readonly signed: readonly DrawingPage[];
  /** The names of the pictures of its 3D that it has. */
  readonly pictured: ReadonlySet<string>;
};

/** Its number in the set, and which sheet of its drawing it is. */
export type SheetName = Pick<DrawingPage, 'code' | 'part'>;

export interface DrawingsToKeep {
  readonly designId: string;
  readonly saved: number;
  readonly versionId: string;
  readonly pages: readonly DrawingPage[];
  /** Who it is for: a set that waits for the signs waits for them to the last. */
  readonly forWhom: DrawingReader;
  readonly roofs: RoofFacts;
  /** The paper, once its sheets have an id. */
  readonly contentOf: (sheetsId: string) => DrawingsPaperContent;
}

/** `not_signed`: a sign that the set waits for was taken back while the sheets were drawn. */
export type DrawingsKept =
  | { readonly outcome: 'kept'; readonly paper: Pick<StoredPaper<'drawings'>, 'id' | 'content'> }
  | { readonly outcome: 'not_signed'; readonly missing: readonly DesignSignKind[] };

/** The drawings of a version of a design, and the papers that show them, on the runtime pool. */
@Injectable()
export class StudioDrawingsPaperRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * The design's version as it stands, kept before anything is drawn: a large design takes a while to draw, and no row
   * is locked meanwhile. `null`: the design or its site was saved since it was counted, and nothing is kept.
   */
  versionToDraw(
    tenantId: string,
    ask: VersionAsk,
    only: readonly DrawingCode[],
    act: Act,
  ): Promise<VersionToDraw | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const of = await versionDrawnIn(tx, tenantId, ask, act);
      if (of === null) return null;
      const { signs } = await signsNowIn(tx, tenantId, ask.designId, ask.roofs);
      const signed = await signedIn(tx, tenantId, signs, only);
      const pictured = await viewsKeptIn(tx, tenantId, of.id);
      const said = await stageDrawnIn(tx, tenantId, ask);
      return { ...of, ...said, signs: paperSignsOf(signs), signed, pictured };
    });
  }

  /**
   * The same for a sign that is about to be given; `null` also where the design was sent back, or its papers became
   * those of another stage, unseen.
   */
  versionToSign(
    tenantId: string,
    ask: VersionAsk,
    sign: Parameters<typeof isSentBackSince>[1] & {
      /** The line on the person's screen that says what the papers are for; `undefined`: their device does not know it. */
      readonly stage: string | null | undefined;
    },
    act: Act,
  ): Promise<VersionStaged | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      // Locked first: what is compared here is what the sheets are then drawn with.
      if (!(await lockedDesign(tx, tenantId, ask.designId))) return null;
      const newest = await newestLinesIn(tx, tenantId, ask.designId);
      if (isSentBackSince(newest, sign)) return null;
      const line = await stageLineIn(tx, tenantId, ask.designId);
      if (sign.stage !== undefined && sign.stage !== (line?.id ?? null)) return null;
      const of = await versionDrawnIn(tx, tenantId, ask, act);
      return of && { ...of, ...(await stageDrawnIn(tx, tenantId, ask)) };
    });
  }

  /** Keeps the sheets that a sign covers with the version that it is of. */
  keepSigned(
    tenantId: string,
    sheets: Pick<DrawingsToKeep, 'versionId' | 'pages'>,
    act: Act,
  ): Promise<string> {
    return this.db.withTenantTransaction(tenantId, (tx) =>
      sheetsKeptIn(tx, { tenantId, ...sheets }, act),
    );
  }

  /** Keeps the sheets with their version, and the paper that shows them. */
  keep(
    tenantId: string,
    { designId, saved, versionId, pages, forWhom, roofs, contentOf }: DrawingsToKeep,
    act: Act,
  ): Promise<DrawingsKept> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      if (waitsForSigns(forWhom)) {
        const { signs } = await signsNowIn(tx, tenantId, designId, roofs);
        const missing = signsAwaited(forWhom, signs);
        if (missing.length > 0) return { outcome: 'not_signed', missing };
      }
      const content = contentOf(await sheetsKeptIn(tx, { tenantId, versionId, pages }, act));
      const paper = { tenantId, designId, saved, versionId, content, withRates: false };
      return { outcome: 'kept', paper: await paperKeptIn(tx, paper, act) };
    });
  }

  /** The sheets that a sign of a design names, none where it names none; `null`: the design has no such sign. */
  async sheetsOfSign(
    tenantId: string,
    designId: string,
    signId: string,
  ): Promise<readonly DrawingPage[] | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [line] = await tx
        .select({ said: designSign.said })
        .from(designSign)
        .where(
          and(
            eq(designSign.tenantId, tenantId),
            eq(designSign.designId, designId),
            eq(designSign.id, signId),
          ),
        );
      if (line === undefined) return null;
      const { papers } = designSignSaidSchema.parse(line.said);
      return papers === undefined ? [] : pagesIn(tx, tenantId, papers.sheetsId);
    });
  }

  /** The sheets that a paper names. */
  async pagesOf(tenantId: string, sheetsId: string): Promise<readonly DrawingPage[]> {
    return this.db.withTenantTransaction(tenantId, (tx) => pagesIn(tx, tenantId, sheetsId));
  }

  /** What the sheet at this place of the set, from 1, is called; `null`: the set has none there. */
  async sheetNameOf(tenantId: string, sheetsId: string, sheet: number): Promise<SheetName | null> {
    const { sheets, tenantId: owner, id } = designVersionDrawings;
    const at = sql`${sheets} -> ${sheet - 1}::int`;
    const [row] = await this.db.withTenantTransaction(tenantId, (tx) =>
      tx
        .select({
          code: sql<string | null>`${at} ->> 'code'`,
          part: sql<string | null>`${at} ->> 'part'`,
        })
        .from(designVersionDrawings)
        .where(and(eq(owner, tenantId), eq(id, sheetsId))),
    );
    if (row === undefined) throw new Error('the sheets of a paper are not there');
    return row.code === null ? null : { code: row.code, part: row.part };
  }
}

/** The design's version as it stands, and the design as it is saved; `null`: it was saved since it was counted. */
export async function versionDrawnIn(
  tx: DbTransaction,
  tenantId: string,
  ask: VersionAsk,
  act: Act,
): Promise<VersionToSign | null> {
  const of = await versionIn(tx, tenantId, ask, act);
  if (of === null) return null;
  // Its row is locked since the version was made: this is the save that was counted.
  const saved = await documentRowOf(tx, tenantId, ask.designId, false);
  if (saved === null) throw new Error('the design of the drawings is not there');
  return { ...of, document: studioDocumentSchema.parse(saved.body) };
}

/** The sheets of a kept set. */
async function pagesIn(
  tx: DbTransaction,
  tenantId: string,
  sheetsId: string,
): Promise<readonly DrawingPage[]> {
  const { sheets, tenantId: owner, id } = designVersionDrawings;
  const [row] = await tx
    .select({ sheets })
    .from(designVersionDrawings)
    .where(and(eq(owner, tenantId), eq(id, sheetsId)));
  if (row === undefined) throw new Error(`the kept sheets ${sheetsId} are not there`);
  const read = pagesSchema.safeParse(row.sheets);
  if (!read.success) {
    throw new Error(`the kept sheets ${sheetsId} cannot be read`, { cause: read.error });
  }
  return read.data;
}

const isKnown = (code: DrawingPage['code']): boolean => DRAWING_CODES.some((each) => each === code);

/** The sheets that the signs which count name, of those that are asked for: only what waits for that sign today. */
async function signedIn(
  tx: DbTransaction,
  tenantId: string,
  signs: SignsNow['signs'],
  only: readonly DrawingCode[],
): Promise<readonly DrawingPage[]> {
  const set = new Set<DrawingPage['code']>(only);
  const signed: DrawingPage[] = [];
  for (const kind of DESIGN_SIGN_KINDS) {
    const { counts, line } = signs[kind];
    const own = new Set<DrawingPage['code']>(papersOfSign(kind).filter((code) => set.has(code)));
    const papers = counts ? line?.said.papers : undefined;
    if (own.size === 0 || papers === undefined) continue;
    const pages = await pagesIn(tx, tenantId, papers.sheetsId);
    // A set without a sheet that was signed is not a whole one: a machine of the later release makes it.
    if (!pages.every(({ code }) => isKnown(code))) {
      throw new Error(
        `the kept sheets ${papers.sheetsId} have one that this release does not know`,
      );
    }
    signed.push(...pages.filter(({ code }) => own.has(code)));
  }
  return signed;
}

/** The sheets as they are kept: those that are there already, where the version was drawn the same before. */
async function sheetsKeptIn(
  tx: DbTransaction,
  {
    tenantId,
    versionId: designVersionId,
    pages,
  }: Pick<DrawingsToKeep, 'versionId' | 'pages'> & {
    readonly tenantId: string;
  },
  act: Act,
): Promise<string> {
  const table = designVersionDrawings;
  const contentHash = createHash('sha256').update(JSON.stringify(pages)).digest('hex');
  const [kept] = await tx
    .insert(table)
    .values({
      ...{ tenantId, designVersionId, sheets: pages, contentHash },
      ...{ createdAt: new Date(act.now), createdBy: act.actorUserId },
    })
    .onConflictDoNothing({ target: [table.tenantId, table.designVersionId, table.contentHash] })
    .returning({ id: table.id });
  if (kept !== undefined) return kept.id;
  const [same] = await tx
    .select({ id: table.id })
    .from(table)
    .where(
      and(
        eq(table.tenantId, tenantId),
        eq(table.designVersionId, designVersionId),
        eq(table.contentHash, contentHash),
      ),
    );
  if (same === undefined) throw new Error('the sheets are neither written nor there');
  return same.id;
}
