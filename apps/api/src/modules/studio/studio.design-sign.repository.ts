import { Inject, Injectable } from '@nestjs/common';
import type { MemberRef, SignAsk, SignAskWrite } from '@raylinea/contracts';
import {
  type DbTransaction,
  designSign,
  designSignAsk,
  designVersion,
  type TenantPool,
  userAccount,
} from '@raylinea/db';
import {
  type DesignSignKind,
  type NotificationType,
  type RoofFacts,
  type UiLanguage,
} from '@raylinea/domain';
import { and, desc, eq } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { Act } from '../../common/auth/session-context';
import { TENANT_DB } from '../../common/db/tenant.token';
import { lockLeadOfCompany, memberNameOf } from '../crm/crm.public';
import {
  type NoticeWords,
  recipientsFor,
  recordNotificationsOnceTo,
  type TenantQuietHours,
} from '../notification/notification.public';
import {
  isSentBackSince,
  isWrittenSame,
  type SignLine,
  type SignPapers,
  type SignWritten,
} from './internal/design-signs';
import { leadIdOfDesign } from './studio.design-read.repository';
import { newestLinesIn, type SignsNow, signsNowIn } from './studio.design-sign-log.repository';
import { fixersIn, signersIn } from './studio.design-sign-people.repository';
import { type VersionAsk, versionIn } from './studio.design-version.repository';

const asker = alias(userAccount, 'sign_asker');
const asked = alias(userAccount, 'sign_asked');

/** The signs of a design as one person reads them. */
export interface SignsRead extends SignsNow {
  readonly ask: SignAsk | null;
  readonly signers: readonly MemberRef[];
  readonly fixers: readonly MemberRef[];
}

/** A notice to the one person an act names: its words in each language, and the clock of its push. */
export interface SignNotice {
  readonly wordsIn: (language: UiLanguage) => NoticeWords;
  readonly quietHours: TenantQuietHours;
}

/** A line to keep, of the version that the person looked at. */
export interface SignToKeep {
  readonly kind: DesignSignKind;
  readonly said: SignWritten;
  readonly version: Omit<VersionAsk, 'designId'>;
  /** The newest line of this sign on the person's screen. */
  readonly seen: string | null;
  readonly by:
    | {
        readonly decision: 'approved';
        readonly paperFileId: string | null;
        /** What it covers: a sign that names none would stand on every paper of its kind. */
        readonly papers: SignPapers;
      }
    | { readonly decision: 'returned'; readonly sentTo: string; readonly notice: SignNotice };
}

/** `stale`: the design was saved or sent back since the person looked, or the sign is not the newest. `member`: who it goes to may not. */
export type SignKept =
  | { readonly outcome: 'kept'; readonly notified: readonly string[] }
  | { readonly outcome: 'gone' }
  | { readonly outcome: 'stale' }
  | { readonly outcome: 'member' };

const SAYS_NOTHING: SignWritten = { signer: null, note: null, point: null, ticks: [] };
const TOLD_BEFORE: SignKept = { outcome: 'kept', notified: [] };

/**
 * Refused after the line's version was found: thrown, so one that was written for it goes with it. That of a sign is
 * kept before, with its papers.
 */
class NotKept extends Error {
  constructor(readonly outcome: 'stale' | 'member') {
    super(outcome);
  }
}

/**
 * The moment of a new line. The newest line decides, so one written after another is dated after it, also where
 * its request came first.
 */
const dateAfter = (act: Act, last: Date | undefined): Date =>
  new Date(Math.max(act.now, last === undefined ? 0 : last.getTime() + 1));

/** The same act sent again after its answer was lost: the person's own newest line, which their screen never had. */
function isSentAgain(
  last: SignLine | undefined,
  { seen, said, by }: SignToKeep,
  versionId: string,
  { actorUserId }: Act,
): boolean {
  const paper = by.decision === 'approved' ? by.paperFileId : null;
  const sentTo = by.decision === 'returned' ? by.sentTo : null;
  return (
    last !== undefined &&
    last.id !== seen &&
    last.decidedBy === actorUserId &&
    last.decision === by.decision &&
    last.versionId === versionId &&
    last.paperFileId === paper &&
    last.sentTo === sentTo &&
    isWrittenSame(last.said, said)
  );
}

async function newestAskIn(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
): Promise<SignAsk | null> {
  const [row] = await tx
    .select({
      toId: designSignAsk.askedUserId,
      toName: memberNameOf(asked),
      byId: designSignAsk.askedBy,
      byName: memberNameOf(asker),
      at: designSignAsk.askedAt,
      note: designSignAsk.note,
    })
    .from(designSignAsk)
    .innerJoin(asked, eq(asked.id, designSignAsk.askedUserId))
    .innerJoin(asker, eq(asker.id, designSignAsk.askedBy))
    .where(and(eq(designSignAsk.tenantId, tenantId), eq(designSignAsk.designId, designId)))
    .orderBy(desc(designSignAsk.askedAt), desc(designSignAsk.id))
    .limit(1);
  if (row === undefined) return null;
  return {
    to: { userId: row.toId, name: row.toName ?? '' },
    by: { userId: row.byId, name: row.byName ?? '' },
    at: row.at.toISOString(),
    note: row.note,
  };
}

/**
 * The signs of a company's designs on the runtime pool. A line and an ask are written once and never changed. It
 * asks nobody's reach of the design: the service did.
 */
@Injectable()
export class StudioDesignSignRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  read(tenantId: string, designId: string, readerId: string, roofs: RoofFacts): Promise<SignsRead> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const now = await signsNowIn(tx, tenantId, designId, roofs);
      const ask = await newestAskIn(tx, tenantId, designId);
      const signers = await signersIn(tx, tenantId, readerId);
      const askedBy = ask?.by.userId ?? null;
      const fixers = await fixersIn(tx, tenantId, designId, { readerId, askedBy });
      return { ...now, ask, signers, fixers };
    });
  }

  /** Signs a design, or sends it back with the version it is of and the notice: all of that or nothing. */
  async keep(tenantId: string, designId: string, sign: SignToKeep, act: Act): Promise<SignKept> {
    const writing = this.db.withTenantTransaction(tenantId, async (tx): Promise<SignKept> => {
      const { kind, said, version, seen, by } = sign;
      const of = await versionIn(tx, tenantId, { designId, ...version }, act);
      if (of === null) return { outcome: 'stale' };
      // Read under the lead's lock that the version took: no line comes between.
      const newest = await newestLinesIn(tx, tenantId, designId);
      const last = newest.find((line) => line.kind === kind);
      if (isSentAgain(last, sign, of.id, act)) return TOLD_BEFORE;
      if (isSentBackSince(newest, { kind, seen })) throw new NotKept('stale');
      const line = {
        ...{ tenantId, designId, designVersionId: of.id, kind, said },
        ...{ decidedAt: dateAfter(act, last?.decidedAt), decidedBy: act.actorUserId },
      };
      if (by.decision === 'approved') {
        const { decision, paperFileId, papers } = by;
        const signed = { ...line, said: { ...said, papers } };
        await tx.insert(designSign).values({ ...signed, decision, paperFileId });
        return { outcome: 'kept', notified: [] };
      }
      const { decision, sentTo, notice } = by;
      const ask = await newestAskIn(tx, tenantId, designId);
      const people = { readerId: act.actorUserId, askedBy: ask?.by.userId ?? null };
      const fixers = await fixersIn(tx, tenantId, designId, people);
      if (!fixers.some(({ userId }) => userId === sentTo)) throw new NotKept('member');
      await tx.insert(designSign).values({ ...line, decision, sentTo });
      return {
        outcome: 'kept',
        notified: await told(tx, tenantId, designId, sentTo, 'design_returned', notice, act),
      };
    });
    return writing.catch((error: unknown) => {
      if (error instanceof NotKept) return { outcome: error.outcome };
      throw error;
    });
  }

  /** Takes a sign back while it is still the newest line of its kind. */
  takeBack(
    tenantId: string,
    designId: string,
    { kind, signId }: { readonly kind: DesignSignKind; readonly signId: string },
    act: Act,
  ): Promise<SignKept> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      // The lead's lock, as a sign takes it (`versionIn`): a sign given meanwhile is never taken back unseen.
      if (!(await lockedDesign(tx, tenantId, designId))) return { outcome: 'gone' };
      const newest = await newestLinesIn(tx, tenantId, designId);
      const sign = newest.find((line) => line.kind === kind);
      if (sign?.decision === 'taken_back' && sign.decidedBy === act.actorUserId) return TOLD_BEFORE;
      if (sign?.id !== signId || sign.decision !== 'approved') return { outcome: 'stale' };
      await tx.insert(designSign).values({
        ...{ tenantId, designId, designVersionId: sign.versionId, kind },
        decision: 'taken_back',
        said: SAYS_NOTHING,
        ...{ decidedAt: dateAfter(act, sign.decidedAt), decidedBy: act.actorUserId },
      });
      return { outcome: 'kept', notified: [] };
    });
  }

  /** Asks one person: the design opens for them with the same write that tells them. Sent again, it is one ask. */
  ask(
    tenantId: string,
    designId: string,
    { to, note, seen, notice }: SignAskWrite & { readonly notice: SignNotice },
    act: Act,
  ): Promise<SignKept> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      if (!(await lockedDesign(tx, tenantId, designId))) return { outcome: 'gone' };
      const last = await newestAskIn(tx, tenantId, designId);
      const again =
        last !== null &&
        last.at !== seen &&
        last.by.userId === act.actorUserId &&
        last.to.userId === to &&
        last.note === note;
      if (again) return TOLD_BEFORE;
      const signers = await signersIn(tx, tenantId, act.actorUserId);
      if (!signers.some(({ userId }) => userId === to)) return { outcome: 'member' };
      await tx.insert(designSignAsk).values({
        ...{ tenantId, designId, askedUserId: to, note },
        askedAt: dateAfter(act, last === null ? undefined : new Date(last.at)),
        askedBy: act.actorUserId,
      });
      return {
        outcome: 'kept',
        notified: await told(tx, tenantId, designId, to, 'signoff_requested', notice, act),
      };
    });
  }

  /** A kept version's drawing as it was stored; `null`: the design has no such version. */
  drawingOf(tenantId: string, designId: string, number: number): Promise<unknown | null> {
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const [row] = await tx
        .select({ body: designVersion.body })
        .from(designVersion)
        .where(
          and(
            eq(designVersion.tenantId, tenantId),
            eq(designVersion.designId, designId),
            eq(designVersion.number, number),
          ),
        );
      return row?.body ?? null;
    });
  }
}

/** The lead's lock, as every write of a design takes it; `false`: the design is not there. */
async function lockedDesign(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
): Promise<boolean> {
  const leadId = await leadIdOfDesign(tx, tenantId, designId);
  return leadId !== null && (await lockLeadOfCompany(tx, tenantId, leadId)) !== null;
}

/** Tells the one person an act names. That they reach the design was just read, on this transaction. */
async function told(
  tx: DbTransaction,
  tenantId: string,
  designId: string,
  userId: string,
  type: Extract<NotificationType, 'design_returned' | 'signoff_requested'>,
  { wordsIn, quietHours }: SignNotice,
  act: Act,
): Promise<string[]> {
  const people = { ownerUserId: null, assigneeUserId: userId, awaits: null };
  const to = await recipientsFor(tx, tenantId, type, people, async () => true);
  const notice = {
    ...{ tenantId, type, subjectKind: 'design' as const, subjectRef: designId },
    emittedAt: new Date(act.now),
  };
  return recordNotificationsOnceTo(tx, to, notice, wordsIn, quietHours);
}
