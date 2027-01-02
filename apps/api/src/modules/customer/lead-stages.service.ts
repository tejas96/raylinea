import { Inject, Injectable } from '@nestjs/common';
import type { LeadSetUp } from '@raylinea/contracts';
import {
  changesBetween,
  inPhases,
  isBuiltIn,
  STAGES_MAX,
  type StagePhase,
  type StageTone,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { nextVersion, refuseStale } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { moveAll } from './lead-place.repository';
import { addStages, changeRow, lockRow, removeRow, stagesOf } from './lead-set-up.repository';
import { refuseSameName } from './lead-set-up.rules';
import { countIn, LeadSetUpService } from './lead-set-up.service';

export interface StageFields {
  readonly name?: string;
  readonly tone?: StageTone;
  readonly usualDays?: number | null;
}

/** The stages of a board, in the three parts of a sale and its two ends. */
@Injectable()
export class LeadStagesService {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(LeadSetUpService) private readonly setUp: LeadSetUpService) {}

  addStage(
    actor: Actor,
    boardId: string,
    {
      name,
      tone = 'neutral',
      usualDays = null,
      phase,
    }: StageFields & {
      readonly name: string;
      readonly phase: StagePhase;
    },
  ): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.setUp.act(actor, async (tx) => {
      await lockRow(tx, 'board', companyId, boardId);
      const stages = await stagesOf(tx, companyId, boardId);
      if (stages.length >= STAGES_MAX) refuse('TOO_MANY', 'There is no room for one more stage.');
      refuseSameName(stages, name);
      await addStages(tx, [
        {
          tenantId: companyId,
          boardId,
          phase,
          name,
          tone,
          usualDays,
          position: stages.length,
          version: 1,
          updatedAt: new Date(),
          updatedBy: actor.memberId,
        },
      ]);
      await order(
        tx,
        companyId,
        boardId,
        stages.map(({ id }) => id),
      );
      return { what: 'stage', name };
    });
  }

  orderStages(actor: Actor, boardId: string, ids: readonly string[]): Promise<LeadSetUp> {
    return this.setUp.act(actor, async (tx) => {
      const board = await lockRow(tx, 'board', actor.companyId, boardId);
      await order(tx, actor.companyId, boardId, ids);
      return { what: 'board', name: board.name ?? board.key };
    });
  }

  changeStage(
    actor: Actor,
    id: string,
    { version, ...sent }: StageFields & { readonly version: number },
  ): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.setUp.act(actor, async (tx) => {
      const row = await lockRow(tx, 'stage', companyId, id);
      await refuseStale(tx, companyId, row, version);
      if (sent.name !== undefined) {
        refuseSameName(await stagesOf(tx, companyId, row.boardId), sent.name, id);
      }
      await changeRow(tx, 'stage', companyId, id, { ...sent, ...nextVersion(row, actor) });
      return {
        what: 'stage',
        name: row.name ?? row.meaning,
        changes: sent.name === undefined ? {} : changesBetween({ name: row.name }, sent),
      };
    });
  }

  removeStage(actor: Actor, id: string, moveToId?: string): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.setUp.act(actor, async (tx) => {
      const row = await lockRow(tx, 'stage', companyId, id);
      if (isBuiltIn(row)) refuse('IS_BUILT_IN', 'A board needs this stage.');
      const count = await countIn(tx, companyId, [row]);
      if (count > 0 && moveToId === undefined) {
        refuse('HAS_LEADS', 'Say where its leads go.', { count });
      }
      if (moveToId !== undefined) {
        const to = (await stagesOf(tx, companyId, row.boardId)).find(
          (stage) => stage.id === moveToId && stage.id !== id,
        );
        if (to === undefined) return refuse('STAGE_UNKNOWN', 'This board has no such stage.');
        await moveAll(tx, companyId, [id], to);
      }
      await removeRow(tx, 'stage', companyId, id);
      return { what: 'stage', name: row.name ?? row.meaning, isGone: true };
    });
  }
}

async function order(
  tx: CompanyTx,
  companyId: string,
  boardId: string,
  ids: readonly string[],
): Promise<void> {
  const sorted = inPhases(await stagesOf(tx, companyId, boardId), ids);
  for (const [position, stage] of sorted.entries()) {
    if (stage.position !== position) {
      await changeRow(tx, 'stage', companyId, stage.id, { position });
    }
  }
}
