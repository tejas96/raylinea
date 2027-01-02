import { outcomeOf, type StageMeaning, stageAfter } from '@raylinea/domain';
import type { EventActor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { nextVersion } from '../../common/db/versions';
import { endLeadTask } from '../task/task.public';
import { noteLead } from './lead.notes';
import { changeLead, type LeadRow, lockAnyLead } from './lead.repository';
import { type StageRow, stagesOf } from './lead-set-up.repository';
import { choiceSaid } from './lead-set-up.rules';

interface Why {
  readonly lostReason?: string | null;
  readonly lostNote?: string | null;
  /** It follows from something that happened, and nobody dragged it. */
  readonly byItself?: StageMeaning;
}

/** A stage as the log keeps it: the company's own name, or the meaning that is a word. */
const said = (stage: StageRow | undefined) => stage?.name ?? stage?.meaning ?? null;

function typeOf(from: LeadRow['outcome'], to: LeadRow['outcome']) {
  if (to === 'won') return 'lead.won' as const;
  if (to === 'lost') return 'lead.lost' as const;
  return from === 'open' ? ('lead.stageChanged' as const) : ('lead.revived' as const);
}

/** Why a sale is lost; one that is not has no reason. */
const reasonOf = (stage: StageRow, { lostReason = null, lostNote }: Why) =>
  stage.meaning === 'lost'
    ? { lostReason, lostNote: lostNote || null }
    : { lostReason: null, lostNote: null };

async function factsOf(tx: CompanyTx, row: LeadRow, why: Why) {
  const { tenantId, ownerId, outcome, lostNote, valueAmount } = row;
  const lostReason = await choiceSaid(tx, tenantId, 'lostReason', row.lostReason);
  return {
    ownerId,
    ...(outcome === 'lost' ? { lostReason, text: lostNote } : {}),
    ...(outcome === 'won' && valueAmount !== null ? { valueAmount: String(valueAmount) } : {}),
    ...(why.byItself === undefined ? {} : { isByItself: true }),
  };
}

/** Puts a lead into a stage. An end closes what was still to do, and a lead that comes back is open again. */
export async function moveTo(
  tx: CompanyTx,
  actor: EventActor,
  row: LeadRow,
  stage: StageRow,
  why: Why = {},
): Promise<LeadRow> {
  const reason = reasonOf(stage, why);
  if (row.stageId === stage.id && row.lostReason === reason.lostReason) return row;
  const now = new Date();
  const outcome = outcomeOf(stage);
  const before = (await stagesOf(tx, row.tenantId, row.boardId)).find(
    ({ id }) => id === row.stageId,
  );
  const changed = await changeLead(tx, row.tenantId, row.id, {
    boardId: stage.boardId,
    stageId: stage.id,
    outcome,
    stageSince: now,
    closedAt: outcome === 'open' ? null : now,
    ...reason,
    ...(why.byItself === undefined ? {} : { movesDone: [...row.movesDone, why.byItself] }),
    ...nextVersion(row, actor),
  });
  if (outcome !== 'open') {
    await endLeadTask(tx, actor, row.id, 'followUp', 'dropped');
    await endLeadTask(tx, actor, row.id, 'visit', 'dropped');
  }
  await noteLead(tx, actor, changed, typeOf(row.outcome, outcome), {
    changes: { stage: { from: said(before), to: said(stage) } },
    facts: await factsOf(tx, changed, why),
  });
  return changed;
}

/** Takes a lead forward because of what happened, once for each thing. */
export async function moveBy(
  tx: CompanyTx,
  actor: EventActor,
  row: LeadRow,
  happened: StageMeaning,
): Promise<LeadRow> {
  const stages = await stagesOf(tx, row.tenantId, row.boardId);
  const next = stageAfter(stages, row, happened);
  return next === null ? row : moveTo(tx, actor, row, next, { byItself: happened });
}

/** The same for another part: an offer that was sent, a proposal that was accepted. */
export async function moveLead(
  tx: CompanyTx,
  actor: EventActor,
  leadId: string,
  happened: StageMeaning,
): Promise<void> {
  const row = await lockAnyLead(tx, actor.companyId, leadId);
  if (row !== null) await moveBy(tx, actor, row, happened);
}
