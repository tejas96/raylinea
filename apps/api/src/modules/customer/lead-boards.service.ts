import { Inject, Injectable } from '@nestjs/common';
import type { LeadSetUp } from '@raylinea/contracts';
import {
  BOARDS_MAX,
  type CustomerType,
  changesBetween,
  START_BOARDS,
  stageLike,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { nextVersion, refuseStale } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { sortIntoBoards } from './lead.boards';
import { moveAll } from './lead-place.repository';
import {
  addBoard,
  addStages,
  type BoardRow,
  boardsOf,
  changeRow,
  lockRow,
  removeRow,
  type StageRow,
  stagesOf,
  startStages,
} from './lead-set-up.repository';
import { refuseSameName } from './lead-set-up.rules';
import { countIn, LeadSetUpService } from './lead-set-up.service';

/** The boards of a company: which kinds of customers each takes. */
@Injectable()
export class LeadBoardsService {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(LeadSetUpService) private readonly setUp: LeadSetUpService) {}

  addBoard(
    actor: Actor,
    { name, types }: { readonly name: string; readonly types: readonly CustomerType[] },
  ): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.setUp.act(actor, async (tx) => {
      const boards = await boardsOf(tx, companyId);
      if (boards.length >= BOARDS_MAX) refuse('TOO_MANY', 'There is no room for one more board.');
      refuseSameName(boards, name);
      const id = await addBoard(tx, {
        tenantId: companyId,
        name,
        types: [...types],
        isRest: false,
        position: boards.length,
        version: 1,
        updatedAt: new Date(),
        updatedBy: actor.memberId,
      });
      const [usual] = START_BOARDS;
      if (usual === undefined) throw new Error('there is no board to start from');
      await addStages(tx, startStages(companyId, id, usual.stages));
      await takeTypes(tx, actor, boards, id, types);
      return { what: 'board', name };
    });
  }

  changeBoard(
    actor: Actor,
    id: string,
    sent: {
      readonly name?: string;
      readonly types?: readonly CustomerType[];
      readonly isRest?: true;
      readonly version: number;
    },
  ): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.setUp.act(actor, async (tx) => {
      const row = await lockRow(tx, 'board', companyId, id);
      await refuseStale(tx, companyId, row, sent.version);
      const boards = await boardsOf(tx, companyId);
      if (sent.name !== undefined) refuseSameName(boards, sent.name, id);
      if (sent.isRest === true) await endRest(tx, companyId, boards);
      await changeRow(tx, 'board', companyId, id, {
        ...(sent.name === undefined ? {} : { name: sent.name }),
        ...(sent.types === undefined ? {} : { types: [...sent.types] }),
        ...(sent.isRest === undefined ? {} : { isRest: true }),
        ...nextVersion(row, actor),
      });
      await takeTypes(tx, actor, boards, id, sent.types ?? []);
      return {
        what: 'board',
        name: sent.name ?? row.name ?? row.key,
        changes: changesBetween(
          { name: row.name, types: row.types },
          { name: sent.name ?? row.name, types: sent.types ?? row.types },
        ),
      };
    });
  }

  /** Its leads and the types that it took go to the board that is named, or nothing happens. */
  removeBoard(actor: Actor, id: string, moveToId?: string): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.setUp.act(actor, async (tx) => {
      const row = await lockRow(tx, 'board', companyId, id);
      if (row.isRest) refuse('IS_REST', 'This board takes all others. Choose another for that.');
      const stages = await stagesOf(tx, companyId, id);
      const count = await countIn(tx, companyId, stages);
      if (count > 0 && moveToId === undefined) {
        refuse('HAS_LEADS', 'Say where its leads go.', { count });
      }
      if (moveToId !== undefined) await passBoard(tx, row, stages, moveToId);
      for (const stage of stages) await removeRow(tx, 'stage', companyId, stage.id);
      await removeRow(tx, 'board', companyId, id);
      await sortIntoBoards(tx, companyId);
      return { what: 'board', name: row.name ?? row.key, isGone: true };
    });
  }
}

/** A kind of customer stands on one board: the one that takes it takes it away from the others. */
async function takeTypes(
  tx: CompanyTx,
  actor: Actor,
  boards: readonly BoardRow[],
  id: string,
  types: readonly CustomerType[],
): Promise<void> {
  for (const other of boards) {
    const left = other.types.filter((type) => !types.includes(type));
    if (other.id === id || left.length === other.types.length) continue;
    await changeRow(tx, 'board', actor.companyId, other.id, {
      types: left,
      ...nextVersion(other, actor),
    });
  }
  await sortIntoBoards(tx, actor.companyId);
}

/** One board takes all that no other takes. */
async function endRest(
  tx: CompanyTx,
  companyId: string,
  boards: readonly BoardRow[],
): Promise<void> {
  for (const { id } of boards.filter(({ isRest }) => isRest)) {
    await changeRow(tx, 'board', companyId, id, { isRest: false });
  }
}

/** The leads of a board and the kinds of customers that it took go to another one. */
async function passBoard(
  tx: CompanyTx,
  { tenantId, types }: BoardRow,
  stages: readonly StageRow[],
  toId: string,
): Promise<void> {
  const target = await lockRow(tx, 'board', tenantId, toId);
  const others = await stagesOf(tx, tenantId, toId);
  for (const stage of stages) {
    const to = stageLike(others, stage);
    if (to !== undefined) await moveAll(tx, tenantId, [stage.id], to);
  }
  await changeRow(tx, 'board', tenantId, toId, {
    types: [...new Set([...target.types, ...types])],
  });
}
