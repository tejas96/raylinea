import { Inject, Injectable } from '@nestjs/common';
import type { SteelFrameSigned } from '@raylinea/contracts';
import { type DbTransaction, steelFrame, type TenantPool } from '@raylinea/db/studio';
import type { Act } from '@raylinea/server/auth/session-context';
import { type CreationKey, type Keyed, replayOf } from '@raylinea/server/creation-key';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { and, asc, count, eq, isNull } from 'drizzle-orm';

const frameColumns = {
  id: steelFrame.id,
  version: steelFrame.version,
  name: steelFrame.name,
  frame: steelFrame.frame,
  signedBy: steelFrame.signedBy,
  signedNumber: steelFrame.signedNumber,
  signedOn: steelFrame.signedOn,
  archivedAt: steelFrame.archivedAt,
};

/** A company frame as stored: its frame is the column's envelope, read whole by the service. */
export type StoredSteelFrame = NonNullable<Awaited<ReturnType<typeof lockedFrame>>>;

/** What a new frame is written with. */
export interface SteelFrameToAdd {
  readonly name: string;
  readonly frame: typeof steelFrame.$inferInsert.frame;
  readonly signed: SteelFrameSigned | null;
}

/** The columns a change sets, as the service decided them from the frame as it stands. */
export interface SteelFrameChange {
  readonly name: string;
  readonly frame: typeof steelFrame.$inferInsert.frame;
  /** A new signature; left out, the signature stays as it is. */
  readonly signed?: SteelFrameSigned;
}

/** Why a change or an archive was not made; the service names each one. */
export interface SteelFrameRefused {
  readonly outcome: 'not-found' | 'stale' | 'needs-approval' | 'signed' | 'signed-limits';
}

export type SteelFrameOutcome =
  | { readonly outcome: 'saved'; readonly frame: StoredSteelFrame }
  | SteelFrameRefused;

/**
 * A company's own steel frames on the runtime pool. Every read and write is the
 * company's own: another company's frame answers as no frame. A change locks the row and is decided
 * on what it holds then, so two changes made on one version land one, and the other is told.
 */
@Injectable()
export class StudioSteelFramesRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  /** One page of the frames not archived, by name and id, and how many match the same `where`. */
  list(tenantId: string, page: { readonly limit: number; readonly offset: number }) {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const where = and(eq(steelFrame.tenantId, tenantId), isNull(steelFrame.archivedAt));
      const rows = await tx
        .select(frameColumns)
        .from(steelFrame)
        .where(where)
        .orderBy(asc(steelFrame.name), asc(steelFrame.id))
        .limit(page.limit)
        .offset(page.offset);
      const [total] = await tx.select({ n: count() }).from(steelFrame).where(where);
      return { rows, totalCount: total?.n ?? 0 };
    });
  }

  add(
    tenantId: string,
    toAdd: SteelFrameToAdd,
    key: CreationKey | null,
    act: Act,
  ): Promise<Keyed<StoredSteelFrame>> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      if (key !== null) {
        const [made] = await tx
          .select({ ...frameColumns, fingerprint: steelFrame.creationFingerprint })
          .from(steelFrame)
          .where(and(eq(steelFrame.tenantId, tenantId), eq(steelFrame.creationKey, key.key)));
        if (made !== undefined) {
          const { fingerprint, ...row } = made;
          return replayOf(row, fingerprint, key);
        }
      }
      const now = new Date(act.now);
      const [row] = await tx
        .insert(steelFrame)
        .values({
          tenantId,
          version: 1,
          name: toAdd.name,
          frame: toAdd.frame,
          ...signedColumns(toAdd.signed, act),
          createdAt: now,
          createdBy: act.actorUserId,
          updatedAt: now,
          updatedBy: act.actorUserId,
          creationKey: key?.key,
          creationFingerprint: key?.fingerprint,
        })
        .returning(frameColumns);
      if (row === undefined) throw new Error('the steel frame insert returned no row');
      return { outcome: 'created', row };
    });
  }

  /**
   * A change made on `version`: refused when the frame changed since, else decided by `decide` on the
   * frame as it stands under the lock, and written with the next version.
   */
  save(
    tenantId: string,
    frameId: string,
    version: number,
    decide: (stored: StoredSteelFrame) => SteelFrameChange | SteelFrameRefused,
    act: Act,
  ): Promise<SteelFrameOutcome> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const stored = await lockedFrame(tx, tenantId, frameId);
      if (stored === null || stored.archivedAt !== null) return { outcome: 'not-found' };
      if (stored.version !== version) return { outcome: 'stale' };
      const change = decide(stored);
      if ('outcome' in change) return change;
      const [row] = await tx
        .update(steelFrame)
        .set({
          version: stored.version + 1,
          name: change.name,
          frame: change.frame,
          ...(change.signed === undefined ? {} : signedColumns(change.signed, act)),
          updatedAt: new Date(act.now),
          updatedBy: act.actorUserId,
        })
        .where(and(eq(steelFrame.tenantId, tenantId), eq(steelFrame.id, frameId)))
        .returning(frameColumns);
      if (row === undefined)
        throw new Error(`steel frame ${frameId} vanished inside its own write`);
      return { outcome: 'saved', frame: row };
    });
  }

  /**
   * Out of the company's list; a design that took it keeps its own copy. `mayArchive` decides on the
   * frame as it stands under the lock. An archived frame stays as it is.
   */
  archive(
    tenantId: string,
    frameId: string,
    mayArchive: (stored: StoredSteelFrame) => boolean,
    act: Act,
  ): Promise<{ readonly outcome: 'archived' } | SteelFrameRefused> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const stored = await lockedFrame(tx, tenantId, frameId);
      if (stored === null) return { outcome: 'not-found' };
      if (stored.archivedAt !== null) return { outcome: 'archived' };
      if (!mayArchive(stored)) return { outcome: 'needs-approval' };
      await tx
        .update(steelFrame)
        .set({
          archivedAt: new Date(act.now),
          updatedAt: new Date(act.now),
          updatedBy: act.actorUserId,
        })
        .where(and(eq(steelFrame.tenantId, tenantId), eq(steelFrame.id, frameId)));
      return { outcome: 'archived' };
    });
  }
}

/** The four signature columns: all of them, or none. */
function signedColumns(signed: SteelFrameSigned | null, act: Act) {
  return signed === null
    ? {}
    : {
        signedBy: signed.by,
        signedNumber: signed.number,
        signedOn: signed.on,
        signedByUser: act.actorUserId,
      };
}

async function lockedFrame(tx: DbTransaction, tenantId: string, frameId: string) {
  const [row] = await tx
    .select(frameColumns)
    .from(steelFrame)
    .where(and(eq(steelFrame.tenantId, tenantId), eq(steelFrame.id, frameId)))
    .for('update');
  return row ?? null;
}
