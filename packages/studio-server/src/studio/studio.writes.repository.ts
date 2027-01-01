import { Inject, Injectable } from '@nestjs/common';
import type { CreateDesign, SaveSite } from '@raylinea/contracts';
import { type DbTransaction, design, type TenantPool } from '@raylinea/db/studio';
import {
  type DesignActRefusal,
  type DesignMount,
  type RoofFacts,
  roundPin,
  sameSiteSeen,
} from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { type CreationKey, type Keyed, replayOf } from '@raylinea/server/creation-key';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { type TenantMoney } from '@raylinea/server/wire-parts';
import { and, desc, eq, max, ne } from 'drizzle-orm';
import { dealHost } from '../deal/deal.public';
import { copyBomRates } from './studio.bom-rates.repository';
import { dealIdOfDesign } from './studio.design-read.repository';
import { copyDrawing } from './studio.drawing-copy.repository';
import { siteSeenNowOf } from './studio.repository';
import { drawingsFollowPin, storedPinOf } from './studio.site-drawings.repository';

export type CreateOutcome =
  | { readonly outcome: 'not-found' }
  | { readonly outcome: 'copy-not-found' }
  | { readonly outcome: 'refused'; readonly refusal: DesignActRefusal }
  | Keyed<string>;

export type OpenOutcome =
  | { readonly outcome: 'not-found' }
  | { readonly outcome: 'not-yours-to-make' }
  | { readonly outcome: 'refused'; readonly refusal: DesignActRefusal }
  | { readonly outcome: 'opened'; readonly designId: string; readonly made: boolean };

export type SaveOutcome =
  | { readonly outcome: 'saved' }
  | { readonly outcome: 'not-found' }
  | { readonly outcome: 'refused'; readonly refusal: DesignActRefusal };

/**
 * The site still reads as the form that sends the save read it: a form left open on an older read
 * never writes over a newer save, nor asks about roofs it has not seen. The caller holds the deal's
 * lock, so no other save lands between this read and the write. A save from an older client, which
 * sends no read, is taken as before.
 */
async function stillSeen(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
  seen: SaveSite['seen'],
): Promise<boolean> {
  if (seen === undefined) return true;
  const now = await siteSeenNowOf(tx, tenantId, designId);
  return now !== null && sameSiteSeen(seen, now);
}

/** The design an earlier send with this retry key made, or `null` when the key is new. */
async function madeWith(
  tx: DbTransaction,
  tenantId: string,
  key: CreationKey,
): Promise<Keyed<string> | null> {
  const [made] = await tx
    .select({ id: design.id, fingerprint: design.creationFingerprint })
    .from(design)
    .where(and(eq(design.tenantId, tenantId), eq(design.creationKey, key.key)));
  return made === undefined ? null : replayOf(made.id, made.fingerprint, key);
}

/** Where the new design's panels go: a copy's as its source has them, else on the roof; `null` when the deal holds no such source. */
async function mountFor(
  tx: DbTransaction,
  tenantId: string,
  dealId: string,
  copyOf: string | null,
): Promise<DesignMount | null> {
  if (copyOf === null) return 'roof';
  const [source] = await tx
    .select({ mount: design.mount })
    .from(design)
    .where(and(eq(design.tenantId, tenantId), eq(design.dealId, dealId), eq(design.id, copyOf)));
  return source?.mount ?? null;
}

/** Writes the deal's next design — the caller holds the deal's lock, so the number is its own. */
async function insertDesign(
  tx: DbTransaction,
  on: { readonly tenantId: string; readonly dealId: string },
  mount: DesignMount,
  copyOf: string | null,
  key: CreationKey | null,
  act: Act,
): Promise<string> {
  const [last] = await tx
    .select({ ordinal: max(design.ordinal) })
    .from(design)
    .where(and(eq(design.tenantId, on.tenantId), eq(design.dealId, on.dealId)));
  const now = new Date(act.now);
  const [made] = await tx
    .insert(design)
    .values({
      ...on,
      ordinal: (last?.ordinal ?? 0) + 1,
      mount,
      status: 'draft',
      recommended: false,
      duplicatedFrom: copyOf,
      createdAt: now,
      createdBy: act.actorUserId,
      updatedAt: now,
      updatedBy: act.actorUserId,
      creationKey: key?.key,
      creationFingerprint: key?.fingerprint,
    })
    .returning({ id: design.id });
  if (made === undefined) throw new Error('the design insert returned no row');
  return made.id;
}

/**
 * A design's writes on the runtime pool. Every write locks the design's deal first — the one lock
 * order a deal write takes — and reads its scope after the lock, so a deal that moved to someone
 * else while the write waited answers as no such design.
 */
@Injectable()
export class StudioWritesRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /**
   * The deal's next design: empty, or a copy of one of its designs with its drawing. The deal's row
   * lock makes the number its own — two people starting at once get N and N+1 — and a closed deal takes none.
   */
  create(
    reader: Reader,
    dealId: string,
    body: CreateDesign,
    facts: RoofFacts,
    key: CreationKey | null,
    act: Act,
  ): Promise<CreateOutcome> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx): Promise<CreateOutcome> => {
      const held = await dealHost().hold(tx, reader, dealId);
      if (held === null) return { outcome: 'not-found' };
      const replay = key === null ? null : await madeWith(tx, tenantId, key);
      if (replay !== null) return replay;
      if (held.closed) return { outcome: 'refused', refusal: 'host_closed' };
      const mount = await mountFor(tx, tenantId, dealId, body.copyOf);
      if (mount === null) return { outcome: 'copy-not-found' };
      const made = await insertDesign(tx, { tenantId, dealId }, mount, body.copyOf, key, act);
      if (body.copyOf !== null) {
        const copied = { from: body.copyOf, to: made };
        await copyDrawing(tx, tenantId, copied, facts, act);
        await copyBomRates(tx, tenantId, copied);
      }
      // Starting a design is work on its deal: a dormant one returns to its stage.
      await dealHost().workedOn(tx, held);
      return { outcome: 'created', row: made };
    });
  }

  /**
   * The deal's newest design, or its first one made now where the person may make one. The deal's row
   * lock makes two people who ask at once get the same one.
   */
  open(reader: Reader, dealId: string, mayMake: boolean, act: Act): Promise<OpenOutcome> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx): Promise<OpenOutcome> => {
      const held = await dealHost().hold(tx, reader, dealId);
      if (held === null) return { outcome: 'not-found' };
      const [newest] = await tx
        .select({ id: design.id })
        .from(design)
        .where(and(eq(design.tenantId, tenantId), eq(design.dealId, dealId)))
        .orderBy(desc(design.ordinal))
        .limit(1);
      if (newest !== undefined) return { outcome: 'opened', designId: newest.id, made: false };
      if (!mayMake) return { outcome: 'not-yours-to-make' };
      if (held.closed) return { outcome: 'refused', refusal: 'host_closed' };
      const designId = await insertDesign(tx, { tenantId, dealId }, 'roof', null, null, act);
      await dealHost().workedOn(tx, held);
      return { outcome: 'opened', designId, made: true };
    });
  }

  /**
   * Site details, saved whole. The site's facts are the deal's, so they go through the deal's own
   * edit path — each changed one a timeline entry; where the panels go is the design's. A moved pin
   * takes every design's drawing with it (`drawingsFollowPin`). Sent again with what is stored, it
   * writes nothing.
   */
  saveSite(
    reader: Reader,
    designId: string,
    body: SaveSite,
    money: TenantMoney,
    act: Act,
  ): Promise<SaveOutcome> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx): Promise<SaveOutcome> => {
      const dealId = await dealIdOfDesign(tx, tenantId, designId);
      if (dealId === null) return { outcome: 'not-found' };
      const held = await dealHost().hold(tx, reader, dealId);
      if (held === null) return { outcome: 'not-found' };
      if (held.closed) return { outcome: 'refused', refusal: 'host_closed' };
      const { mount, capturedAt, name, address, pin, removeRoofs, seen, answersMove, ...site } =
        body;
      if (!(await stillSeen(tx, tenantId, designId, seen))) {
        return { outcome: 'refused', refusal: 'site_changed' };
      }
      // The drawings follow the pin first: a move that would leave roofs behind writes nothing.
      const before = await storedPinOf(tx, tenantId, dealId);
      const move = { before, after: roundPin(pin), remove: removeRoofs === true };
      if (!(await drawingsFollowPin(tx, { tenantId, dealId }, move, act))) {
        return { outcome: 'refused', refusal: 'roofs_off_site' };
      }
      const edit = { ...site, siteName: name, siteAddress: address, sitePin: pin };
      const by = { ...act, capturedAt: new Date(capturedAt), answersMove };
      await dealHost().save(tx, reader, dealId, edit, money, by);
      await tx
        .update(design)
        .set({ mount, updatedAt: new Date(act.now), updatedBy: act.actorUserId })
        .where(
          and(eq(design.tenantId, tenantId), eq(design.id, designId), ne(design.mount, mount)),
        );
      return { outcome: 'saved' };
    });
  }

  /**
   * Marks the design as its deal's recommended one, or takes the mark off. A deal carries the mark
   * on one design at most, so the others lose it first. The deal whose designs changed, or `null`.
   */
  recommend(reader: Reader, designId: string, recommended: boolean): Promise<string | null> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const dealId = await dealIdOfDesign(tx, tenantId, designId);
      if (dealId === null || (await dealHost().hold(tx, reader, dealId)) === null) return null;
      const ofLead = and(eq(design.tenantId, tenantId), eq(design.dealId, dealId));
      if (recommended) {
        await tx
          .update(design)
          .set({ recommended: false })
          .where(and(ofLead, eq(design.recommended, true), ne(design.id, designId)));
      }
      await tx
        .update(design)
        .set({ recommended })
        .where(and(ofLead, eq(design.id, designId), ne(design.recommended, recommended)));
      return dealId;
    });
  }
}
