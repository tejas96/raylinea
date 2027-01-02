import type { ConnectionChange } from '@raylinea/contracts';
import { type OwnValue, taskRemindAt } from '@raylinea/domain';
import type { EventActor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { firstVersion, nextVersion } from '../../common/db/versions';
import { writeNote } from '../note/note.public';
import { putLeadTask } from '../task/task.public';
import {
  addConnection,
  type ConnectionRow,
  type CustomerRow,
  changeConnection,
  changeCustomer,
  changeSite,
  connectionsOf,
  sitesOf,
} from './customer.repository';
import { connectionColumns, siteColumns } from './customer.rules';
import { noteDate } from './lead.dates';
import { makeLead } from './lead.maker';
import { moveTo } from './lead.moves';
import { noteLead } from './lead.notes';
import { changeLead, type LeadRow, lockAnyLead } from './lead.repository';
import type { RowReason } from './lead-import.cells';
import { type CheckedRow, forwardOf, stageOf, type There } from './lead-import.check';
import type { ImportGround } from './lead-import.ground';
import type { ReadRow } from './lead-import.reader';
import type { ImportRow } from './lead-import.repository';

/** A row becomes a lead. Nobody is greeted and no rule starts: it is the past that moves in. */
export async function saveNew(
  tx: CompanyTx,
  ground: ImportGround,
  sheet: ImportRow,
  { read }: CheckedRow,
): Promise<string> {
  const { actor, company } = ground;
  const isOver = read.closedOn !== null;
  const { lead } = await makeLead(tx, actor, company, {
    ...read.seed,
    stage: await stageOf(tx, ground, read),
    // A sale that is over is given to nobody by the rules.
    ownerId: read.seed.ownerId ?? (isOver ? null : undefined),
    more: { ...read.seed.more, importId: sheet.id },
  });
  await noteLead(tx, actor, lead, 'lead.fromList', { facts: { name: sheet.fileName } });
  await addRest(tx, ground, lead, read);
  return lead.id;
}

/** The notes of the sheet, and a next call that is still to come. */
async function addRest(
  tx: CompanyTx,
  { actor, company }: ImportGround,
  lead: LeadRow,
  { notes, followUpOn, seed }: ReadRow,
): Promise<void> {
  if (notes !== '') {
    await writeNote(tx, actor, {
      subject: { kind: 'lead', id: lead.id, label: seed.name },
      customerId: lead.customerId,
      leadId: lead.id,
      text: notes,
    });
  }
  if (followUpOn === null || lead.outcome !== 'open') return;
  const due = { dueOn: followUpOn, dueTime: null };
  const remindAt = taskRemindAt(due, company.self, Date.now());
  const set = await putLeadTask(tx, actor, {
    leadId: lead.id,
    customerId: lead.customerId,
    kind: 'followUp',
    ...due,
    note: null,
    assigneeId: lead.ownerId ?? actor.memberId ?? '',
    remindAt: remindAt === null ? null : new Date(remindAt),
  });
  await noteDate(tx, actor, lead, set);
}

const CUSTOMER_FIELDS = ['phone2', 'email', 'type', 'language'] as const;
const LEAD_FIELDS = ['valueAmount', 'sizeKwp', 'pays', 'lender'] as const;
const isEmpty = (value: unknown) => value === null || value === undefined;

/** Only what is empty, by the names of the columns. */
function missing<Name extends string>(
  names: readonly Name[],
  has: Readonly<Record<Name, unknown>>,
  given: Readonly<Partial<Record<Name, unknown>>>,
): Partial<Record<Name, never>> {
  return Object.fromEntries(
    names.flatMap((name) =>
      isEmpty(has[name]) && !isEmpty(given[name]) ? [[name, given[name]]] : [],
    ),
  ) as Partial<Record<Name, never>>;
}

/** Fills the empty fields of a lead that is here, and takes it forward, never back. Its source stays. */
export async function fillIn(
  tx: CompanyTx,
  ground: ImportGround,
  sheet: ImportRow,
  { read, reasons }: CheckedRow,
  { leadId, customerId }: There,
  customer: CustomerRow,
): Promise<RowReason[]> {
  const { actor } = ground;
  const { companyId } = actor;
  const lead = await lockAnyLead(tx, companyId, leadId);
  if (lead === null) return [...reasons];
  const person = missing(CUSTOMER_FIELDS, customer, {
    ...read.seed,
    // The number of the sheet that is not theirs yet stands beside it.
    phone2:
      customer.phone === null || read.seed.phone === customer.phone
        ? read.seed.phone2
        : read.seed.phone,
  });
  const sale = missing(LEAD_FIELDS, lead, { ...read.seed.more });
  const own = Object.entries(read.seed.more?.own ?? {}).filter(([id]) => isEmpty(lead.own[id]));
  if (Object.keys(person).length > 0) {
    await changeCustomer(tx, companyId, customerId, { ...person, ...nextVersion(customer, actor) });
  }
  const isChanged = Object.keys(sale).length + own.length > 0;
  const next = isChanged
    ? await changeLead(tx, companyId, leadId, {
        ...sale,
        own: { ...lead.own, ...(Object.fromEntries(own) as Record<string, OwnValue>) },
        ...nextVersion(lead, actor),
      })
    : lead;
  const house = await fillHouse(tx, ground, lead, read);
  const forward = forwardOf(ground.rows, next, read.stage);
  if (forward !== null) {
    await moveTo(tx, actor, next, forward, { lostReason: read.seed.more?.lostReason ?? null });
  }
  const filled = [
    ...Object.keys(person),
    ...Object.keys(sale).map((name) => (name === 'valueAmount' ? 'value' : name)),
    ...own.map(([id]) => `own.${id}`),
    ...house,
  ].map((column): RowReason => ({ reason: 'filled', column }));
  if (read.notes !== '') await addRest(tx, ground, next, { ...read, followUpOn: null });
  await noteLead(tx, actor, next, 'lead.fromList', { facts: { name: sheet.fileName } });
  return [
    ...reasons,
    ...filled,
    ...(forward === null ? [] : [{ reason: 'filled', column: 'stage', value: lead.stageId }]),
  ];
}

async function fillHouse(
  tx: CompanyTx,
  { actor, company }: ImportGround,
  lead: LeadRow,
  { seed }: ReadRow,
): Promise<string[]> {
  const { companyId } = actor;
  const house = (await sitesOf(tx, companyId, [lead.customerId])).find(
    ({ id }) => id === lead.siteId,
  );
  if (house === undefined) return [];
  const filled: string[] = [];
  const address = Object.keys(house.address).length === 0 ? seed.address : undefined;
  const hasAddress = address !== undefined && Object.keys(address).length > 0;
  const roofType = house.roofType === null ? (seed.roofType ?? null) : null;
  if (hasAddress) filled.push('address');
  if (roofType !== null) filled.push('roofType');
  if (filled.length > 0) {
    await changeSite(tx, companyId, house.id, {
      ...siteColumns(company.pack, {
        ...(hasAddress ? { address } : {}),
        ...(roofType === null ? {} : { roofType }),
      }),
      ...nextVersion(house, actor),
    });
  }
  const isFilled = await fillMeter(tx, actor, house.id, seed.connection);
  return isFilled ? [...filled, 'connection'] : filled;
}

/** Answers whether the sheet knew something that the meter did not. */
async function fillMeter(
  tx: CompanyTx,
  actor: EventActor,
  siteId: string,
  sent: ConnectionChange | undefined,
): Promise<boolean> {
  const { companyId } = actor;
  const [meter] = await connectionsOf(tx, companyId, [siteId]);
  const columns = connectionColumns({ ...sent });
  const missing = meter === undefined ? columns : missingOf(meter, columns);
  if (Object.values(missing).every(isEmpty)) return false;
  if (meter === undefined) {
    const at = { tenantId: companyId, siteId, isMain: true };
    await addConnection(tx, { ...missing, ...at, ...firstVersion(actor) });
  } else {
    await changeConnection(tx, companyId, meter.id, { ...missing, ...nextVersion(meter, actor) });
  }
  return true;
}

/** What the meter does not know yet. Its use is one fact in three columns: all of it is there, or none. */
function missingOf(
  meter: ConnectionRow,
  columns: ReturnType<typeof connectionColumns>,
): Partial<ConnectionRow> {
  const isUsed = meter.useAmount !== null || meter.useMonths !== null;
  const { useKind, useAmount, useMonths, ...others } = columns;
  const use =
    isUsed || (isEmpty(useAmount) && isEmpty(useMonths)) ? {} : { useKind, useAmount, useMonths };
  return {
    ...Object.fromEntries(
      Object.entries(others).filter(
        ([name, value]) => !isEmpty(value) && meter[name as keyof ConnectionRow] === null,
      ),
    ),
    ...Object.fromEntries(Object.entries(use).filter(([, value]) => value !== undefined)),
  };
}
