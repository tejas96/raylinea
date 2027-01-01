import { type DbTransaction, proposal, proposalVersion } from '@raylinea/db/studio';
import type { InputPins, ProposalVersionSnapshot } from '@raylinea/domain';
import {
  minorUnitsToDecimal,
  proposalNumberOf,
  versionSnapshotEnvelopeOf,
} from '@raylinea/domain/server';
import { memberAct, recordAuditEntry } from '@raylinea/server/audit';
import type { Act } from '@raylinea/server/auth/session-context';
import type { CreationKey } from '@raylinea/server/creation-key';
import { and, eq } from 'drizzle-orm';
import { type DealRef, dealHost } from '../deal/deal.public';

/** One version as Generate decided it: what is frozen, under which number, for which deal. */
export interface FrozenVersion {
  readonly proposalId: string;
  readonly deal: DealRef;
  readonly version: number;
  readonly number: number;
  /** The proposal's first Generate: the one that took its number. */
  readonly first: boolean;
  /** When the proposal began to count against the plan; `null` until this Generate. */
  readonly countedAt: Date | null;
  readonly snapshot: ProposalVersionSnapshot;
  readonly pins: InputPins;
  readonly changeNote: string | null;
  readonly capturedAt: Date;
  readonly minorUnitDigits: number;
}

/**
 * Writes one frozen version: its row, the proposal's number and latest version, the
 * audit entries with who and the amount, and the host is told — inside the
 * transaction that holds the deal, the proposal and the company's counter.
 */
export async function writeVersion(
  tx: DbTransaction,
  tenantId: string,
  frozen: FrozenVersion,
  key: CreationKey | null,
  act: Act,
): Promise<void> {
  const { proposalId, version, number, snapshot } = frozen;
  const { money } = snapshot;
  const now = new Date(act.now);
  const [made] = await tx
    .insert(proposalVersion)
    .values({
      tenantId,
      proposalId,
      version,
      snapshot: versionSnapshotEnvelopeOf(snapshot),
      pins: frozen.pins,
      currencyCode: money.currency,
      payableMinor: money.payable,
      trigger: version === 1 ? 'first_generate' : 'regenerate',
      changeNote: frozen.changeNote,
      generatedAt: now,
      generatedBy: act.actorUserId,
      creationKey: key?.key,
      creationFingerprint: key?.fingerprint,
    })
    .returning({ id: proposalVersion.id });
  if (made === undefined) throw new Error('the version insert returned no row');
  await tx
    .update(proposal)
    .set({
      number,
      latestVersion: version,
      payableMinor: money.payable,
      countedAt: frozen.countedAt ?? now,
      updatedAt: now,
      updatedBy: act.actorUserId,
    })
    .where(and(eq(proposal.tenantId, tenantId), eq(proposal.id, proposalId)));
  const amount = {
    version,
    amount: minorUnitsToDecimal(money.payable, frozen.minorUnitDigits),
    currencyCode: money.currency,
  };
  if (frozen.first) {
    await recordAuditEntry(tx, {
      ...memberAct(
        'proposals.proposal_generated',
        tenantId,
        { kind: 'proposal', ref: proposalId },
        act,
      ),
      changePayload: amount,
    });
  }
  await recordAuditEntry(tx, {
    ...memberAct(
      'proposals.version_created',
      tenantId,
      { kind: 'proposal_version', ref: made.id },
      act,
    ),
    changePayload: amount,
  });
  await dealHost().generated(
    tx,
    frozen.deal,
    { proposalId, number: proposalNumberOf(number), version, payable: amount.amount },
    { ...act, capturedAt: frozen.capturedAt },
  );
}
