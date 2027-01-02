import { boardFor, stageLike } from '@raylinea/domain';
import type { CompanyTx } from '../../common/db/company-db';
import { placedLeads, placeLeads } from './lead-place.repository';
import { boardsOf, stagesOf } from './lead-set-up.repository';

/**
 * Puts every lead on the board that takes its customer's type, into the stage that stands for its old one.
 * After a change of the boards, or of one customer's type.
 */
export async function sortIntoBoards(
  tx: CompanyTx,
  companyId: string,
  customerId?: string,
): Promise<void> {
  const boards = await boardsOf(tx, companyId);
  const stages = await stagesOf(tx, companyId);
  const moves = new Map<string, string[]>();
  for (const { id, boardId, stageId, type } of await placedLeads(tx, companyId, customerId)) {
    const board = boardFor(boards, type);
    const old = stages.find((stage) => stage.id === stageId);
    if (board === undefined || board.id === boardId || old === undefined) continue;
    const next = stageLike(
      stages.filter((stage) => stage.boardId === board.id),
      old,
    );
    if (next !== undefined) moves.set(next.id, [...(moves.get(next.id) ?? []), id]);
  }
  for (const [stageId, ids] of moves) {
    const to = stages.find(({ id }) => id === stageId);
    if (to !== undefined) await placeLeads(tx, companyId, ids, to);
  }
}
