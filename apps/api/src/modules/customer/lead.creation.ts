import { Inject, Injectable } from '@nestjs/common';
import type { NewLead } from '@raylinea/contracts';
import { emailKeyOf, isFromOutside, stageLike } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CreationKey } from '../../common/creation-key';
import type { CompanyTx } from '../../common/db/company-db';
import { nextVersion } from '../../common/db/versions';
import type { Sight } from '../../common/deal/lead-sight.repository';
import { refuse, refuseConflict } from '../../common/errors/refuse';
import { writeNote } from '../note/note.public';
import { connectionsOf, nameOfCustomer, readCustomer, sitesOf } from './customer.repository';
import { checkPhones } from './customer.rules';
import { LeadCompanies, type LeadCompany } from './lead.company';
import { doublesOf } from './lead.doubles';
import { answerDue, type LeadSeed, makeLead } from './lead.maker';
import { moveTo } from './lead.moves';
import { noteLead } from './lead.notes';
import { refuseNoPartner } from './lead.people';
import { changeLead, type LeadRow, readLead } from './lead.repository';
import { type StageRow, stagesOf } from './lead-set-up.repository';
import { choiceSaid, refuseUnknownChoice } from './lead-set-up.rules';

/** A lead that a person writes down: the checks around `makeLead`. */
@Injectable()
export class LeadCreation {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(LeadCompanies) private readonly companies: LeadCompanies) {}

  async add(
    tx: CompanyTx,
    actor: Actor,
    sight: Sight,
    sent: NewLead,
    key: CreationKey | null,
  ): Promise<LeadRow> {
    const company = await this.companies.of(tx, actor);
    checkPhones(company.pack, { phone: sent.phone });
    if (sent.source !== undefined) {
      await refuseUnknownChoice(tx, actor.companyId, 'source', sent.source);
    }
    const customer =
      sent.customerId === undefined ? undefined : await readCustomer(tx, sight, sent.customerId);
    if (customer === undefined) await this.refuseSame(tx, sight, sent);
    const isPartner = isFromOutside(actor.role.preset);
    if (!isPartner && sent.partnerId != null) {
      await refuseNoPartner(tx, actor.companyId, sent.partnerId);
    }
    const { lead, isGiven } = await makeLead(tx, actor, company, {
      ...sent,
      ...(await this.like(tx, sight, sent)),
      customer,
      email: sent.email == null ? null : emailKeyOf(sent.email),
      // Whoever adds one works on it. What a partner brings goes to the team by its rules.
      ownerId: isPartner ? undefined : actor.memberId,
      partnerId: isPartner ? actor.memberId : sent.partnerId,
      key,
    });
    await noteLead(tx, actor, lead, 'lead.created', {
      facts: {
        ownerId: lead.ownerId,
        source: await choiceSaid(tx, actor.companyId, 'source', lead.source),
        isGiven,
      },
    });
    if (sent.note) await this.addNote(tx, actor, lead, sent.note);
    return lead;
  }

  async askAgain(tx: CompanyTx, actor: Actor, row: LeadRow, note: string | null): Promise<void> {
    const company: LeadCompany = await this.companies.of(tx, actor);
    const now = new Date();
    // Somebody who asks again is no lost one any more.
    const open =
      row.outcome === 'lost'
        ? await moveTo(tx, actor, row, await likeFirst(tx, row), { byItself: 'new' })
        : row;
    await changeLead(tx, actor.companyId, row.id, {
      askedAgainAt: now,
      triedAt: null,
      lateToldAt: null,
      answerDueAt: open.outcome === 'open' ? answerDue(company, +now) : null,
      ...nextVersion(open, actor),
    });
    await noteLead(tx, actor, row, 'lead.askedAgain', { facts: { ownerId: row.ownerId } });
    if (note) await this.addNote(tx, actor, row, note);
  }

  /** One way to reach them, and nobody else with the same number or address. */
  private async refuseSame(tx: CompanyTx, sight: Sight, sent: NewLead): Promise<void> {
    if (!sent.phone && !sent.email) {
      refuse('NO_CONTACT', 'A phone number or a mail address is needed.');
    }
    if (sent.isOther === true) return;
    const [double] = (await doublesOf(tx, sight, { phone: sent.phone, email: sent.email })).filter(
      ({ by }) => by !== 'address',
    );
    if (double === undefined) return;
    refuseConflict('IS_DOUBLE', 'Somebody with this number or address is here already.', {
      by: double.by,
      customerId: double.customerId,
      ...(double.leadId === null ? {} : { leadId: double.leadId }),
    });
  }

  /** The house and the meter of a lead that is like this one; never who lives there. */
  private async like(
    tx: CompanyTx,
    sight: Sight,
    { likeLeadId, type, connection }: NewLead,
  ): Promise<Partial<LeadSeed>> {
    if (likeLeadId === undefined) return {};
    const like = await readLead(tx, sight, likeLeadId);
    const [meter] = await connectionsOf(tx, sight.companyId, [like.lead.siteId]);
    const house = (await sitesOf(tx, sight.companyId, [like.customer.id])).find(
      ({ id }) => id === like.lead.siteId,
    );
    return {
      type: type ?? like.customer.type,
      roofType: house?.roofType ?? null,
      connection: {
        ...(meter === undefined
          ? {}
          : {
              gridCompany: meter.gridCompany,
              tariff: meter.tariff,
              phases: meter.phases,
              loadKw: meter.loadKw,
              useKind: meter.useKind,
              useAmount: meter.useAmount,
              useMonths: meter.useMonths === null ? null : [...meter.useMonths],
            }),
        ...connection,
      },
    };
  }

  private async addNote(tx: CompanyTx, actor: Actor, lead: LeadRow, text: string): Promise<void> {
    const label = (await nameOfCustomer(tx, actor.companyId, lead.customerId)) ?? undefined;
    await writeNote(tx, actor, {
      subject: { kind: 'lead', id: lead.id, label },
      customerId: lead.customerId,
      leadId: lead.id,
      text,
    });
  }
}

/** The first stage of the board on which the lead stands. */
async function likeFirst(tx: CompanyTx, { tenantId, boardId }: LeadRow): Promise<StageRow> {
  const stages = await stagesOf(tx, tenantId, boardId);
  const first = stageLike(stages, { meaning: 'new', phase: 'enquiry' });
  if (first === undefined) throw new Error('a board has no stage');
  return first;
}
