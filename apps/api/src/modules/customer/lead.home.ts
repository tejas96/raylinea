import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import type { HomeLine } from '@raylinea/contracts';
import { dayAt, placeOf, timeAt } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { sightOf } from '../../common/deal/lead-sight.repository';
import { HomeLines, HomeSteps, WaitingCounts } from '../../common/home/home-sources';
import { countWaiting, waitingLeads } from './lead-home.repository';
import { hasLeads } from './lead-people.repository';

const uses = ({ hiddenPages }: Actor) => !hiddenPages.has('leads');
const NONE = { late: 0, today: 0, others: 0, tomorrow: 0, noDay: 0 };

/** What the first page and the menu know of leads: the first one, and those that wait for a first call. */
@Injectable()
export class LeadHome implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(HomeSteps) private readonly steps: HomeSteps,
    @Inject(HomeLines) private readonly lines: HomeLines,
    @Inject(WaitingCounts) private readonly waiting: WaitingCounts,
  ) {}

  onModuleInit(): void {
    this.steps.register({
      name: 'lead.first',
      isFor: uses,
      isDone: (tx, actor) => hasLeads(tx, actor.companyId),
    });
    this.lines.register({
      name: 'lead',
      read: async (tx, actor, limit) =>
        uses(actor) ? linesOf(tx, actor, limit) : { lines: [], counts: NONE },
    });
    this.waiting.register({
      name: 'leads',
      read: async (tx, actor) => {
        if (!uses(actor)) return { count: 0, isLate: false };
        const { all, late } = await countWaiting(tx, await sightOf(tx, actor), new Date());
        return { count: all, isLate: late > 0 };
      },
    });
  }
}

async function linesOf(tx: CompanyTx, actor: Actor, limit: number) {
  const now = new Date();
  const sight = await sightOf(tx, actor);
  const { all, late } = await countWaiting(tx, sight, now);
  const lines = (await waitingLeads(tx, sight, limit)).map(
    ({ id, name, address, answerDueAt }): HomeLine => ({
      id,
      kind: 'lead.unanswered',
      group: answerDueAt !== null && answerDueAt <= now ? 'late' : 'today',
      subject: { kind: 'lead', id, label: name },
      detail: placeOf(address),
      day: answerDueAt === null ? null : dayAt(actor, +answerDueAt),
      time: answerDueAt === null ? null : timeAt(actor, +answerDueAt),
      personName: null,
    }),
  );
  return { lines, counts: { ...NONE, late, today: all - late } };
}
