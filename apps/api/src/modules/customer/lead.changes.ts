import { ForbiddenException } from '@nestjs/common';
import type { LeadChange } from '@raylinea/contracts';
import {
  changesBetween,
  isFromOutside,
  isOwnValue,
  type OwnValue,
  type PlainValue,
} from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { memberNames, nextVersion } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { refuseNoTaker } from '../../common/work/work-taker';
import { lockSite } from './customer.repository';
import type { LeadCompany } from './lead.company';
import { noteLead } from './lead.notes';
import { refuseNoPartner } from './lead.people';
import { changeLead, type LeadRow } from './lead.repository';
import { choicesOf, type OwnFieldRow, ownFieldsOf } from './lead-set-up.repository';
import { refuseUnknownChoice } from './lead-set-up.rules';

type Sent = Omit<LeadChange, 'version'>;

interface OwnChange {
  readonly id: string;
  readonly name: string;
  readonly from: OwnValue | null;
  readonly to: OwnValue | null;
}

/** What somebody learned about a sale: its size, its source, the company's own fields. */
export async function changeFacts(
  tx: CompanyTx,
  actor: Actor,
  company: LeadCompany,
  row: LeadRow,
  sent: Sent,
): Promise<void> {
  await check(tx, actor, company, row, sent);
  const next = columnsOf(sent);
  const before = await said(tx, row);
  const changes = changesBetween(before, await said(tx, { ...row, ...next }));
  const own = await ownChanges(tx, row, sent.own);
  const hasFacts = Object.keys(changes).length > 0;
  if (!hasFacts && own.length === 0) return;
  await changeLead(tx, actor.companyId, row.id, {
    ...next,
    ...(own.length === 0 ? {} : { own: withChanges(row.own, own) }),
    ...nextVersion(row, actor),
  });
  if (hasFacts) {
    const designerId = changes.designer === undefined ? null : (sent.designerId ?? null);
    await noteLead(tx, actor, row, designerId === null ? 'lead.changed' : 'lead.designGiven', {
      changes,
      facts: designerId === null ? {} : { designerId },
    });
  }
  for (const { name, from, to } of own) {
    await noteLead(tx, actor, row, 'lead.changed', {
      changes: { ownValue: { from, to } },
      facts: { field: name },
    });
  }
}

function columnsOf({ own: _own, valueAmount, lender, ...rest }: Sent): Partial<LeadRow> {
  return {
    ...rest,
    ...(lender === undefined ? {} : { lender: lender || null }),
    ...(valueAmount === undefined
      ? {}
      : { valueAmount: valueAmount === null ? null : Number(valueAmount) }),
  };
}

async function check(
  tx: CompanyTx,
  actor: Actor,
  { pack }: LeadCompany,
  row: LeadRow,
  { source, designerId, partnerId, siteId, pays, valueAmount }: Sent,
): Promise<void> {
  const { companyId } = actor;
  if (valueAmount !== undefined && !actor.rights.has('money.see')) {
    throw new ForbiddenException('Your role does not see amounts of money.');
  }
  if (source !== undefined) await refuseUnknownChoice(tx, companyId, 'source', source);
  if (designerId != null && designerId !== row.designerId) {
    await refuseNoTaker(tx, companyId, designerId, 'lead');
  }
  if (partnerId !== undefined && partnerId !== row.partnerId) {
    await checkPartner(tx, actor, partnerId);
  }
  if (siteId !== undefined) await lockSite(tx, companyId, row.customerId, siteId);
  if (pays != null && !pack.payments.financing.some((way) => way.id === pays)) {
    refuse('CHOICE_UNKNOWN', 'This market has no such way to pay.');
  }
}

async function checkPartner(tx: CompanyTx, actor: Actor, partnerId: string | null): Promise<void> {
  if (isFromOutside(actor.role.preset)) refuse('MAY_NOT_GIVE', 'This lead stays with you.');
  if (partnerId !== null) await refuseNoPartner(tx, actor.companyId, partnerId);
}

function readOwn(
  fields: readonly OwnFieldRow[],
  id: string,
  value: OwnValue | null,
): Pick<OwnChange, 'name' | 'to'> {
  const field = fields.find((each) => each.id === id);
  if (field === undefined) return refuse('OWN_FIELD_WRONG', 'There is no such field.');
  const to = value === '' ? null : value;
  if (to !== null && !isOwnValue(field, to)) {
    refuse('OWN_FIELD_WRONG', 'This field takes another kind of value.', { field: field.name });
  }
  return { name: field.name, to };
}

async function ownChanges(tx: CompanyTx, row: LeadRow, sent: Sent['own']): Promise<OwnChange[]> {
  if (sent === undefined) return [];
  const fields = await ownFieldsOf(tx, row.tenantId);
  return Object.entries(sent)
    .map(([id, value]) => ({ id, from: row.own[id] ?? null, ...readOwn(fields, id, value) }))
    .filter(({ from, to }) => from !== to);
}

const withChanges = (own: LeadRow['own'], changes: readonly OwnChange[]): LeadRow['own'] =>
  Object.fromEntries(
    Object.entries({
      ...own,
      ...Object.fromEntries(changes.map(({ id, to }) => [id, to])),
    }).flatMap(([id, value]) => (value === null ? [] : [[id, value]])),
  );

/** A sale as the log compares it: people and sources by their names. */
async function said(tx: CompanyTx, row: LeadRow): Promise<Record<string, PlainValue>> {
  const { tenantId, designerId, partnerId, source, pays, lender, valueAmount, sizeKwp } = row;
  const names = await memberNames(tx, tenantId, [designerId, partnerId]);
  const sources = await choicesOf(tx, tenantId, 'source');
  return {
    source: sources.find(({ key }) => key === source)?.name ?? source,
    designer: names.get(designerId ?? '') ?? null,
    partner: names.get(partnerId ?? '') ?? null,
    pays,
    lender,
    valueAmount: valueAmount === null ? null : String(valueAmount),
    sizeKwp,
  };
}
