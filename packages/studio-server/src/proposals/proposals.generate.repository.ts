import { Inject, Injectable } from '@nestjs/common';
import {
  type DbTransaction,
  proposal,
  proposalVersion,
  type TenantPool,
} from '@raylinea/db/studio';
import {
  type FormatPack,
  type GenerateVerdict,
  type InputPins,
  type ProposalActRefusal,
} from '@raylinea/domain';
import { proposalNumberOf } from '@raylinea/domain/server';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import type { CreationKey } from '@raylinea/server/creation-key';
import { type NamedPerson, personNamed } from '@raylinea/server/db/members.repository';
import { TENANT_DB } from '@raylinea/server/db/tenant.token';
import { lockCounter, nextNumber } from '@raylinea/server/db/tenant-counter.repository';
import { type TenantMoney } from '@raylinea/server/wire-parts';
import { and, count, eq, gte } from 'drizzle-orm';
import { dealHost, type HeldDeal } from '../deal/deal.public';
import type { DocumentStands } from './internal/assemble';
import type { LiveDocument } from './internal/document-wire';
import {
  type DealRecord,
  dealIdOfProposal,
  dealOf,
  drawnFrom,
  type ProposalRecord,
  proposalInScope,
} from './proposals.facts.repository';
import { type FrozenVersion, writeVersion } from './proposals.version-write.repository';

export type GenerateOutcome =
  | {
      readonly outcome: 'done' | 'replayed';
      readonly version: number;
      readonly number: string;
    }
  | { readonly outcome: 'key-reused' }
  | { readonly outcome: 'not-found' | 'note-missing' }
  | { readonly outcome: 'stale'; readonly revision: number }
  | { readonly outcome: 'refused'; readonly refusal: ProposalActRefusal }
  | { readonly outcome: 'not-ready'; readonly verdict: GenerateVerdict }
  | {
      readonly outcome: 'over-limit';
      readonly resetsAt: Date;
      /** "40 of 40": the cycle's count and its limit, said to every reader. */
      readonly used: number;
      readonly limit: number;
    };

/** What one Generate carries beyond the proposal's id. */
export interface GenerateAsk {
  readonly revision: number;
  readonly changeNote: string | null;
  readonly belowCostConfirmed: boolean;
  readonly capturedAt: Date;
}

/** What Generate needs from outside its transaction: the plan, the money scale and the freeze. */
export interface GenerateContext {
  readonly money: TenantMoney;
  readonly formats: FormatPack;
  /** This cycle's proposals: its limit — `null` for none — and the day the count began. */
  readonly allowance: {
    readonly limit: number | null;
    readonly from: Date;
    readonly resetsAt: Date;
  };
  readonly pins: InputPins;
  /** The document as Generate freezes it, with the one checklist's verdict over it. */
  freeze(
    stands: DocumentStands,
    deal: DealRecord,
    by: NamedPerson,
  ): { readonly document: LiveDocument; readonly verdict: GenerateVerdict };
}

/**
 * Generate: the one checklist, then a version frozen whole. The
 * first takes the proposal's number from the company's counter, held for the transaction, so two
 * people generating at once take turns and never collide; it is also when the proposal counts
 * against the plan. One retry key makes one version and one number.
 */
@Injectable()
export class ProposalsGenerateRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(TENANT_DB) private readonly db: TenantPool) {}

  generate(
    reader: Reader,
    proposalId: string,
    ask: GenerateAsk,
    key: CreationKey | null,
    act: Act,
    context: GenerateContext,
  ): Promise<GenerateOutcome> {
    const { tenantId } = reader;
    return this.db.withTenantTransaction(tenantId, async (tx) => {
      const admitted = await admit(tx, reader, proposalId, ask, key);
      if ('outcome' in admitted) return admitted;
      const { stored, held } = admitted;
      const deal = await dealOf(tx, tenantId, held.id, context.formats);
      const by = await personNamed(tx, act.actorUserId);
      const { document, verdict } = context.freeze(drawnFrom(stored), deal, by);
      const money = moneyToFreeze(document, verdict, ask.belowCostConfirmed);
      if (money === null) return { outcome: 'not-ready', verdict };
      const version = (stored.latestVersion ?? 0) + 1;
      if (version > 1 && ask.changeNote === null) return { outcome: 'note-missing' };
      // The company's counter is held from here: first Generates take turns on it.
      await lockCounter(tx, tenantId, 'proposal');
      const used =
        stored.countedAt === null ? await overLimit(tx, tenantId, context.allowance) : null;
      if (used !== null) {
        return { outcome: 'over-limit', resetsAt: context.allowance.resetsAt, ...used };
      }
      const number = stored.number ?? (await nextNumber(tx, tenantId, 'proposal'));
      const frozen: FrozenVersion = {
        proposalId,
        deal: held,
        version,
        number,
        first: stored.number === null,
        countedAt: stored.countedAt,
        snapshot: { ...document, money },
        pins: context.pins,
        changeNote: version === 1 ? null : ask.changeNote,
        capturedAt: ask.capturedAt,
        minorUnitDigits: context.money.minorUnitDigits,
      };
      await writeVersion(tx, tenantId, frozen, key, act);
      return { outcome: 'done', version, number: proposalNumberOf(number) };
    });
  }
}

/**
 * Who may generate this proposal now, in the one lock order — its deal, then the proposal: a retry
 * answers what its first send made, a stale revision is refused, and a closed deal generates nothing.
 */
async function admit(
  tx: DbTransaction,
  reader: Reader,
  proposalId: string,
  ask: GenerateAsk,
  key: CreationKey | null,
): Promise<GenerateOutcome | { readonly stored: ProposalRecord; readonly held: HeldDeal }> {
  const { tenantId } = reader;
  const dealId = await dealIdOfProposal(tx, tenantId, proposalId);
  if (dealId === null) return { outcome: 'not-found' };
  const held = await dealHost().hold(tx, reader, dealId);
  if (held === null) return { outcome: 'not-found' };
  const replay = key === null ? null : await generatedWith(tx, tenantId, proposalId, key);
  if (replay !== null) return replay;
  const stored = await proposalInScope(tx, reader, proposalId, true);
  if (stored === null) return { outcome: 'not-found' };
  if (stored.revision !== ask.revision) return { outcome: 'stale', revision: stored.revision };
  if (held.closed) return { outcome: 'refused', refusal: 'lead_closed' };
  return { stored, held };
}

/**
 * The money a version freezes, or `null` while Generate must wait: a block
 * stands, no price resolves, or the price loses money and the person has not said go on.
 */
function moneyToFreeze(
  document: LiveDocument,
  verdict: GenerateVerdict,
  belowCostConfirmed: boolean,
): LiveDocument['money'] {
  const unconfirmedLoss =
    !belowCostConfirmed && verdict.warnings.some((warn) => warn.check === 'below_cost');
  return verdict.canGenerate && !unconfirmedLoss ? document.money : null;
}

/**
 * This cycle's count and limit when its proposals are used up, else `null`: counted after
 * the counter's lock, so two firsts cannot both pass.
 */
async function overLimit(
  tx: DbTransaction,
  tenantId: string,
  allowance: GenerateContext['allowance'],
): Promise<{ readonly used: number; readonly limit: number } | null> {
  if (allowance.limit === null) return null;
  const [counted] = await tx
    .select({ n: count() })
    .from(proposal)
    .where(and(eq(proposal.tenantId, tenantId), gte(proposal.countedAt, allowance.from)));
  const used = counted?.n ?? 0;
  return used >= allowance.limit ? { used, limit: allowance.limit } : null;
}

/**
 * A retry of the same Generate: the version an earlier send with this key made — the same
 * request answered again, or, for another request under that key, the key's refusal.
 */
async function generatedWith(
  tx: DbTransaction,
  tenantId: string,
  proposalId: string,
  key: CreationKey,
): Promise<GenerateOutcome | null> {
  const [made] = await tx
    .select({
      proposalId: proposalVersion.proposalId,
      version: proposalVersion.version,
      fingerprint: proposalVersion.creationFingerprint,
      number: proposal.number,
    })
    .from(proposalVersion)
    .innerJoin(proposal, eq(proposal.id, proposalVersion.proposalId))
    .where(and(eq(proposalVersion.tenantId, tenantId), eq(proposalVersion.creationKey, key.key)));
  if (made === undefined) return null;
  if (
    made.fingerprint !== key.fingerprint ||
    made.proposalId !== proposalId ||
    made.number === null
  ) {
    return { outcome: 'key-reused' };
  }
  return { outcome: 'replayed', version: made.version, number: proposalNumberOf(made.number) };
}
