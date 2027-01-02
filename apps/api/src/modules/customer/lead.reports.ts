import { Inject, Injectable } from '@nestjs/common';
import type { AnswerReport, SourceReport } from '@raylinea/contracts';
import { costForEach, middleOf, workMinutesBetween } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb } from '../../common/db/company-db';
import { memberFaces } from '../../common/db/versions';
import { sightOf } from '../../common/deal/lead-sight.repository';
import { LeadCompanies } from './lead.company';
import { answersOf, costsBetween, setCost, sourcesOf } from './lead-report.repository';
import { refuseUnknownChoice } from './lead-set-up.rules';

interface Days {
  readonly from: string;
  readonly to: string;
}

/** Where leads come from, what that costs, and how fast they are answered. */
@Injectable()
export class LeadReports {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(LeadCompanies) private readonly companies: LeadCompanies,
  ) {}

  sources(actor: Actor, days: Days): Promise<SourceReport> {
    const { companyId, currencyCode, timeZone } = actor;
    return this.db.read(companyId, async (tx) => {
      const rows = await sourcesOf(tx, await sightOf(tx, actor), { ...days, timeZone });
      const costs = new Map(
        (await costsBetween(tx, companyId, days.from, days.to)).map((each) => [
          each.source,
          each.amount,
        ]),
      );
      // A source that was paid for and brought nobody is the line that matters most.
      const empty = [...costs.keys()]
        .filter((source) => !rows.some((row) => row.source === source))
        .map((source) => ({ source, leads: 0, won: 0, lost: 0, wonAmount: '0' }));
      return {
        currencyCode,
        items: [...rows, ...empty].map((row) => {
          const cost = costs.get(row.source) ?? null;
          return {
            ...row,
            costAmount: cost === null ? null : String(cost),
            perLeadAmount: textOf(costForEach(cost, row.leads)),
            perWonAmount: textOf(costForEach(cost, row.won)),
          };
        }),
      };
    });
  }

  async writeCost(
    actor: Actor,
    source: string,
    { month, amount }: { readonly month: string; readonly amount: string | null },
  ): Promise<void> {
    await this.db.write(actor.companyId, async (tx) => {
      await refuseUnknownChoice(tx, actor.companyId, 'source', source);
      await setCost(tx, {
        companyId: actor.companyId,
        memberId: actor.memberId,
        source,
        month: `${month.slice(0, 'yyyy-MM'.length)}-01`,
        amount: amount === null ? null : Number(amount),
      });
    });
  }

  answers(actor: Actor, days: Days): Promise<AnswerReport> {
    const { companyId, timeZone } = actor;
    return this.db.write(companyId, async (tx) => {
      const { hours, rules } = await this.companies.of(tx, actor);
      const rows = await answersOf(tx, await sightOf(tx, actor), { ...days, timeZone });
      const owners = [...new Set(rows.map(({ ownerId }) => ownerId))];
      const faces = await memberFaces(tx, companyId, owners);
      const items = owners.map((ownerId) => {
        const own = rows.filter((row) => row.ownerId === ownerId);
        const answered = own.flatMap(({ from, triedAt, answerDueAt }) =>
          triedAt === null
            ? []
            : [
                {
                  minutes: workMinutesBetween(hours, actor, +from, +triedAt),
                  isInTime: answerDueAt !== null && triedAt <= answerDueAt,
                },
              ],
        );
        return {
          member: faces.get(ownerId ?? '') ?? null,
          answered: answered.length,
          minutes: middleOf(answered.map(({ minutes }) => minutes)),
          inTime: answered.filter(({ isInTime }) => isInTime).length,
          waiting: own.length - answered.length,
        };
      });
      return {
        goalMinutes: rules.answerMinutes,
        items: items.sort((one, other) => other.answered - one.answered),
      };
    });
  }
}

const textOf = (amount: number | null) => (amount === null ? null : String(amount));
