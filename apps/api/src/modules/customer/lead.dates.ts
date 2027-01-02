import { Inject, Injectable } from '@nestjs/common';
import type { Lead, LeadMoment } from '@raylinea/contracts';
import { type DayTime, type PutOff, putOffTo, type TaskKind, taskRemindAt } from '@raylinea/domain';
import type { Actor, EventActor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { memberNames, nextVersion } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { refuseNoTaker } from '../../common/work/work-taker';
import { endLeadTask, type LeadTaskRow, putLeadTask } from '../task/task.public';
import { LeadCompanies, type LeadCompany } from './lead.company';
import { moveBy } from './lead.moves';
import { noteLead } from './lead.notes';
import { changeLead, type LeadRow } from './lead.repository';
import { LeadService } from './lead.service';

const TIME = 'HH:mm'.length;
type LeadTaskKind = Exclude<TaskKind, 'todo'>;
const SET = { followUp: 'lead.followUpSet', visit: 'lead.visitPlanned' } as const;

/** The day of the next word with a customer, and the day of the visit. A lead has one of each. */
@Injectable()
export class LeadDates {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(LeadService) private readonly leads: LeadService,
    @Inject(LeadCompanies) private readonly companies: LeadCompanies,
  ) {}

  setFollowUp(
    actor: Actor,
    id: string,
    sent: LeadMoment | { readonly putOff: PutOff },
  ): Promise<Lead> {
    return this.leads.act(actor, id, async (tx, row) => {
      const company = await this.companies.of(tx, actor);
      const isPutOff = 'putOff' in sent;
      const moment = isPutOff ? putOffTo(sent.putOff, company.hours, actor, Date.now()) : sent;
      await this.followUp(tx, actor, row, moment);
    });
  }

  async followUp(tx: CompanyTx, actor: Actor, row: LeadRow, moment: LeadMoment): Promise<void> {
    await this.put(tx, actor, row, 'followUp', moment);
  }

  endFollowUp(actor: Actor, id: string): Promise<Lead> {
    return this.leads.act(actor, id, async (tx, row) => {
      const done = await endLeadTask(tx, actor, id, 'followUp', 'done');
      if (done !== null) await noteLead(tx, actor, row, 'lead.followUpDone');
    });
  }

  planVisit(actor: Actor, id: string, moment: LeadMoment): Promise<Lead> {
    return this.leads.act(actor, id, async (tx, row) => {
      await this.put(tx, actor, row, 'visit', moment);
      // Who agreed to a visit was spoken to, also when nobody wrote the call down.
      const at = row.triedAt ?? new Date();
      const spoken =
        row.reachedAt === null
          ? await changeLead(tx, actor.companyId, id, {
              ...{ triedAt: at, reachedAt: at },
              ...nextVersion(row, actor),
            })
          : row;
      await moveBy(tx, actor, spoken, 'surveyPlanned');
    });
  }

  dropVisit(actor: Actor, id: string): Promise<Lead> {
    return this.leads.act(actor, id, async (tx, row) => {
      const gone = await endLeadTask(tx, actor, id, 'visit', 'dropped');
      if (gone !== null) {
        await noteLead(tx, actor, row, 'lead.visitDropped', {
          changes: { dueOn: { from: gone.dueOn, to: null } },
        });
      }
    });
  }

  private async put(
    tx: CompanyTx,
    actor: Actor,
    row: LeadRow,
    kind: LeadTaskKind,
    { dueOn, dueTime = null, note, assigneeId }: LeadMoment,
  ): Promise<void> {
    if (row.outcome !== 'open') refuse('STAGE_UNKNOWN', 'This sale is over.');
    const who = assigneeId ?? row.ownerId ?? actor.memberId;
    await refuseNoTaker(tx, actor.companyId, who, 'lead');
    const remindAt = taskRemindAt({ dueOn, dueTime }, actor, Date.now());
    const set = await putLeadTask(tx, actor, {
      leadId: row.id,
      customerId: row.customerId,
      kind,
      dueOn,
      dueTime,
      note: note || null,
      assigneeId: who,
      remindAt: remindAt === null ? null : new Date(remindAt),
    });
    await noteDate(tx, actor, row, set);
  }
}

export async function noteDate(
  tx: CompanyTx,
  actor: EventActor,
  row: Pick<LeadRow, 'id' | 'tenantId' | 'customerId'>,
  { kind, dueOn, dueTime, note, assigneeId }: LeadTaskRow,
): Promise<void> {
  if (kind === 'todo') return;
  const names = await memberNames(tx, row.tenantId, [assigneeId]);
  await noteLead(tx, actor, row, SET[kind], {
    facts: {
      day: dueOn,
      time: dueTime?.slice(0, TIME) ?? null,
      text: note,
      assigneeId,
      // Who keeps their own date stands on the line already, as the one who set it.
      assignee: assigneeId === actor.memberId ? null : (names.get(assigneeId) ?? null),
    },
  });
}

/** A follow-up that a rule sets: some days after an offer. An open one of a person stays as it is. */
export async function setFollowUpBy(
  tx: CompanyTx,
  actor: EventActor,
  company: LeadCompany,
  row: LeadRow,
  { dueOn, dueTime }: DayTime,
): Promise<void> {
  if (row.outcome !== 'open' || row.ownerId === null) return;
  const remindAt = taskRemindAt({ dueOn, dueTime }, company.self, Date.now());
  const set = await putLeadTask(tx, actor, {
    leadId: row.id,
    customerId: row.customerId,
    kind: 'followUp',
    dueOn,
    dueTime,
    note: null,
    assigneeId: row.ownerId,
    remindAt: remindAt === null ? null : new Date(remindAt),
  });
  await noteDate(tx, actor, row, set);
}
