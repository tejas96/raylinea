import { Inject, Injectable } from '@nestjs/common';
import type { LeadBoard, LeadSetUp } from '@raylinea/contracts';
import { type EventFacts, isFixedChoice, meaningLineOf } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { companySelf } from '../../common/db/company-self.repository';
import { recordEvent } from '../../common/events/event.repository';
import { LeadCompanies } from './lead.company';
import { countUses } from './lead-place.repository';
import {
  boardsOf,
  choicesOf,
  ownFieldsOf,
  type StageRow,
  stagesOf,
  workDaysOf,
} from './lead-set-up.repository';

export interface SetUpChange {
  readonly what: 'board' | 'stage' | 'choice' | 'ownField' | 'rules' | 'territory';
  readonly name?: string | null;
  readonly isGone?: true;
  readonly changes?: Parameters<typeof recordEvent>[2]['changes'];
}

/** How a company works with leads. Every act answers with the whole, so that a page never guesses. */
@Injectable()
export class LeadSetUpService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(LeadCompanies) private readonly companies: LeadCompanies,
  ) {}

  async read(actor: Actor): Promise<LeadSetUp> {
    const there = await this.db.read(actor.companyId, (tx) => wholeOf(tx, actor.companyId));
    if (there.boards.length > 0) return there;
    return this.act(actor, async () => undefined);
  }

  /** One change of the set-up, with what the log says of it, and the whole after it. */
  act(actor: Actor, run: (tx: CompanyTx) => Promise<SetUpChange | undefined>): Promise<LeadSetUp> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      await this.companies.of(tx, await companySelf(tx, companyId));
      const change = await run(tx);
      if (change !== undefined) await noteSetUp(tx, actor, change);
      return wholeOf(tx, companyId);
    });
  }
}

export async function noteSetUp(
  tx: CompanyTx,
  actor: Actor,
  { what, name = null, isGone, changes }: SetUpChange,
): Promise<void> {
  const facts: EventFacts = { what, name, ...(isGone === undefined ? {} : { isGone }) };
  await recordEvent(tx, actor, {
    type: 'lead.setUpChanged',
    subject: { id: actor.companyId, label: null },
    changes,
    facts,
  });
}

/** How many leads stand in these stages. */
export async function countIn(
  tx: CompanyTx,
  companyId: string,
  stages: readonly StageRow[],
): Promise<number> {
  const uses = (await countUses(tx, companyId)).stages;
  return stages.reduce((sum, { id }) => sum + (uses.get(id) ?? 0), 0);
}

export async function wholeOf(tx: CompanyTx, companyId: string): Promise<LeadSetUp> {
  const uses = await countUses(tx, companyId);
  const stages = await stagesOf(tx, companyId);
  const boards = (await boardsOf(tx, companyId)).map((board): LeadBoard => {
    const own = stages
      .filter(({ boardId }) => boardId === board.id)
      .map(({ id, meaning, phase, name, tone, usualDays, version }) => ({
        ...{ id, meaning, phase, name, tone, usualDays, version },
        // A stage that the company added waits for the company.
        turn: meaning === null ? ('us' as const) : meaningLineOf(meaning).turn,
        count: uses.stages.get(id) ?? 0,
      }));
    return {
      id: board.id,
      key: board.key,
      name: board.name,
      types: [...board.types],
      isRest: board.isRest,
      stages: own,
      count: own.reduce((sum, { count }) => sum + count, 0),
      version: board.version,
    };
  });
  const choices = (await choicesOf(tx, companyId)).map(({ id, list, key, name, isOff }) => ({
    ...{ id, list, key, name, isOff },
    isFixed: isFixedChoice(list, key),
    count: (list === 'source' ? uses.sources : uses.lostReasons).get(key) ?? 0,
  }));
  const ownFields = (await ownFieldsOf(tx, companyId)).map(
    ({ id, name, kind, options, version }) => ({ id, name, kind, options: [...options], version }),
  );
  return { boards, choices, ownFields, workDays: [...(await workDaysOf(tx, companyId))] };
}
