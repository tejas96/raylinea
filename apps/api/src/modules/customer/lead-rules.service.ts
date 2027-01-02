import { Inject, Injectable } from '@nestjs/common';
import type { LeadRules, LeadRulesChange } from '@raylinea/contracts';
import {
  changesBetween,
  clearingDay,
  dayAt,
  mayKeepMonths,
  type PrivacyPack,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { companySelf } from '../../common/db/company-self.repository';
import { memberFaces, nextVersion, refuseStale } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { refuseNoTaker } from '../../common/work/work-taker';
import { countSilent, lastClearingWord } from './customer-clearing.repository';
import { LeadCompanies, type LeadCompany } from './lead.company';
import { changeRules, lockRules, type RulesRow } from './lead-set-up.repository';
import { noteSetUp } from './lead-set-up.service';

/** Who gets new leads, by which hours the company answers, and how long it keeps who did not buy. */
@Injectable()
export class LeadRulesService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(LeadCompanies) private readonly companies: LeadCompanies,
  ) {}

  read(actor: Actor): Promise<LeadRules> {
    return this.db.write(actor.companyId, async (tx) =>
      wireOf(tx, actor, await this.companies.of(tx, await companySelf(tx, actor.companyId))),
    );
  }

  change(actor: Actor, { version, ...sent }: LeadRulesChange): Promise<LeadRules> {
    const { companyId } = actor;
    return this.db.write(companyId, async (tx) => {
      const company = await this.companies.of(tx, await companySelf(tx, companyId));
      const row = await lockRules(tx, companyId);
      await refuseStale(tx, companyId, row, version);
      const next = { ...row, ...sent };
      if (next.workFrom >= next.workTo) refuse('HOURS_WRONG', 'The day ends before it begins.');
      refuseTooLong(company.pack.privacy, sent.keepMonths);
      for (const id of sent.memberIds ?? []) {
        if (!row.memberIds.includes(id)) await refuseNoTaker(tx, companyId, id, 'lead');
      }
      const rules = await changeRules(tx, companyId, { ...sent, ...nextVersion(row, actor) });
      const changes = changesBetween(said(row), said(rules));
      if (Object.keys(changes).length > 0) await noteSetUp(tx, actor, { what: 'rules', changes });
      return wireOf(tx, actor, { ...company, rules });
    });
  }
}

function refuseTooLong(pack: PrivacyPack, months: number | null | undefined): void {
  if (months == null || mayKeepMonths(pack, months)) return;
  const { most } = pack.leadKeep;
  const facts = most === null ? undefined : { most };
  refuse('KEPT_TOO_LONG', 'The law does not let you keep them as long as that.', facts);
}

/** What the log compares: plain values, and the people by how many they are. */
const said = ({
  givesOut,
  memberIds,
  answerMinutes,
  followUpDays,
  workFrom,
  workTo,
  workDays,
  language,
  keepMonths,
}: RulesRow) => ({
  ...{ givesOut, answerMinutes, followUpDays, workFrom, workTo, language, keepMonths },
  workDays: workDays.map(String),
  peopleCount: memberIds.length,
});

async function wireOf(
  tx: CompanyTx,
  actor: Actor,
  { rules, pack }: LeadCompany,
): Promise<LeadRules> {
  const faces = await memberFaces(tx, actor.companyId, rules.memberIds);
  return {
    givesOut: rules.givesOut,
    members: rules.memberIds.flatMap((id) => {
      const face = faces.get(id);
      return face === undefined ? [] : [face];
    }),
    answerMinutes: rules.answerMinutes,
    followUpDays: rules.followUpDays,
    workFrom: rules.workFrom,
    workTo: rules.workTo,
    workDays: [...rules.workDays],
    language: rules.language,
    keepMonths: rules.keepMonths,
    keepMost: pack.privacy.leadKeep.most,
    clearing: rules.keepMonths === null ? null : await clearingOf(tx, actor, rules.keepMonths),
    version: rules.version,
  };
}

/** How many go the next time, and when that is. */
async function clearingOf(
  tx: CompanyTx,
  actor: Actor,
  months: number,
): Promise<LeadRules['clearing']> {
  const told = await lastClearingWord(tx, actor.companyId);
  const today = dayAt(actor, Date.now());
  const said = told?.months === months ? clearingDay(dayAt(actor, +told.at)) : null;
  const from = said !== null && said > today ? said : clearingDay(today);
  const count = await countSilent(tx, actor, months, from);
  return count === 0 ? null : { count, from };
}
