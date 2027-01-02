import { boardFor, type ImportChoice, outcomeOf, stageLike } from '@raylinea/domain';
import type { CompanyTx } from '../../common/db/company-db';
import { memberNames } from '../../common/db/versions';
import { readLeads } from './lead.repository';
import { leadOfEach } from './lead-doubles.repository';
import type { RowReason } from './lead-import.cells';
import type { ImportGround } from './lead-import.ground';
import { whoHas } from './lead-import.people.repository';
import { type ReadRow, readRow } from './lead-import.reader';
import type { ImportRow, SheetRow } from './lead-import.repository';
import { boardsOf, type StageRow } from './lead-set-up.repository';

/** Somebody who is here already, and their lead. */
export interface There {
  readonly customerId: string;
  readonly leadId: string;
  readonly ownerName: string | null;
  readonly maySee: boolean;
}

export interface CheckedRow {
  readonly row: SheetRow;
  readonly read: ReadRow;
  readonly there: There | undefined;
  readonly result: NonNullable<SheetRow['result']>;
  readonly reasons: readonly RowReason[];
}

const contactsIn = ({ seed: { phone, phone2, email } }: ReadRow) =>
  [phone, phone2, email].filter((each) => each != null);

/** Who of a batch is here already, and what the one who brings the list may know of them. */
async function thereOf(
  tx: CompanyTx,
  { company, sight }: ImportGround,
  rows: readonly ReadRow[],
): Promise<(row: ReadRow) => There | undefined> {
  const { companyId } = company.self;
  const has = await whoHas(tx, companyId, rows.flatMap(contactsIn));
  const found = await leadOfEach(tx, companyId, [...new Set(has.values())]);
  const leads = new Map(found.map((lead) => [lead.customerId, lead]));
  const ids = found.map(({ id }) => id);
  const seen = sight === undefined ? [] : await readLeads(tx, sight, ids);
  const visible = new Set(seen.map(({ lead }) => lead.id));
  const names = await memberNames(
    tx,
    companyId,
    found.map(({ ownerId }) => ownerId),
  );
  return (row) => {
    const lead = contactsIn(row)
      .map((contact) => leads.get(has.get(contact) ?? ''))
      .find((each) => each !== undefined);
    if (lead === undefined) return undefined;
    return {
      customerId: lead.customerId,
      leadId: lead.id,
      ownerName: names.get(lead.ownerId ?? '') ?? null,
      maySee: visible.has(lead.id),
    };
  };
}

/** What each row will do: make a lead, fill one in, be left out or not come at all. */
export async function checkRows(
  tx: CompanyTx,
  ground: ImportGround,
  { choice }: Pick<ImportRow, 'choice'>,
  rows: readonly SheetRow[],
  seen: Map<string, number>,
): Promise<CheckedRow[]> {
  const read = rows.map((row) => ({ row, read: readRow(ground.rows, row.cells) }));
  const there = await thereOf(
    tx,
    ground,
    read.map((each) => each.read),
  );
  return read.map((each) => {
    const who = there(each.read);
    return { ...each, there: who, ...endOf(each, who, choice, seen) };
  });
}

function endOf(
  { row, read }: Pick<CheckedRow, 'row' | 'read'>,
  there: There | undefined,
  choice: ImportChoice,
  seen: Map<string, number>,
): Pick<CheckedRow, 'result' | 'reasons'> {
  if (read.failure !== null) return { result: 'fail', reasons: [read.failure] };
  const contacts = contactsIn(read);
  const before = contacts.map((contact) => seen.get(contact)).find((at) => at !== undefined);
  if (before !== undefined && before !== row.rowNumber) {
    return { result: 'fail', reasons: [{ reason: 'twiceInFile', value: String(before) }] };
  }
  for (const contact of contacts) seen.set(contact, row.rowNumber);
  if (there === undefined) return { result: 'new', reasons: read.reasons };
  if (!there.maySee) {
    const { ownerName } = there;
    return {
      result: 'skip',
      reasons: [{ reason: 'hasOwner', ...(ownerName === null ? {} : { value: ownerName }) }],
    };
  }
  return choice === 'skip'
    ? { result: 'skip', reasons: [{ reason: 'isDouble' }] }
    : { result: 'update', reasons: read.reasons };
}

/** The stage of a new lead: on the board of its customer's type, the one that stands for the named one. */
export async function stageOf(
  tx: CompanyTx,
  { company, rows }: ImportGround,
  { stage, seed }: ReadRow,
): Promise<StageRow | undefined> {
  const board = boardFor(await boardsOf(tx, company.self.companyId), seed.type ?? null);
  const stages = rows.lists.stages.filter(({ boardId }) => boardId === board?.id);
  return stageLike(stages, stage ?? { meaning: 'new', phase: 'enquiry' });
}

/** A stage of the sheet only ever takes a lead that is here forward. */
export function forwardOf(
  { lists: { stages } }: ImportGround['rows'],
  lead: { readonly boardId: string; readonly stageId: string },
  named: StageRow | undefined,
): StageRow | null {
  if (named === undefined) return null;
  const mine = stages.filter(({ boardId }) => boardId === lead.boardId);
  const now = mine.find(({ id }) => id === lead.stageId);
  const next = stageLike(mine, named);
  if (now === undefined || next === undefined || outcomeOf(now) !== 'open') return null;
  return next.position > now.position ? next : null;
}
