import type { CompanyTx } from '../../common/db/company-db';
import { nextVersion } from '../../common/db/versions';
import {
  changeCustomer,
  changeSite,
  connectionsOf,
  removeConnection,
  sitesOf,
} from './customer.repository';
import { changeLead, lockAnyLead } from './lead.repository';
import type { ImportGround } from './lead-import.ground';
import { takeOut, touchedSince } from './lead-import.people.repository';
import { changeRow, type ImportRow, rowsToDo, type SheetRow } from './lead-import.repository';

const AT_ONCE = 500;
const CUSTOMER_FIELDS = ['phone2', 'email', 'type', 'language'] as const;
const LEAD_FIELDS = {
  value: 'valueAmount',
  sizeKwp: 'sizeKwp',
  pays: 'pays',
  lender: 'lender',
} as const;

/** Takes an import back. A lead that somebody worked on since stays as it is, and its row says so. */
export async function undoRows(
  tx: CompanyTx,
  ground: ImportGround,
  sheet: ImportRow,
  since: Date,
): Promise<{ readonly gone: number; readonly left: number }> {
  const rows = (await rowsToDo(tx, sheet, 'undo', Number.MAX_SAFE_INTEGER)).filter(
    (row): row is SheetRow & { readonly leadId: string } => row.leadId !== null,
  );
  let left = 0;
  for (let at = 0; at < rows.length; at += AT_ONCE) {
    const some = rows.slice(at, at + AT_ONCE);
    const touched = await touchedSince(
      tx,
      sheet.tenantId,
      some.map(({ leadId }) => leadId),
      since,
    );
    left += touched.size;
    await takeOut(
      tx,
      sheet.tenantId,
      some.flatMap(({ leadId, isNew }) => (isNew && !touched.has(leadId) ? [leadId] : [])),
    );
    for (const row of some) {
      if (touched.has(row.leadId)) {
        await changeRow(tx, row, { reasons: [{ reason: 'wasTouched' }] });
      } else {
        if (!row.isNew) await emptyAgain(tx, ground, row);
        await changeRow(tx, row, { leadId: null, isNew: false });
      }
    }
  }
  return { gone: rows.length - left, left };
}

/** What a row filled into a lead that was here is empty again, and the lead stands where it stood. */
async function emptyAgain(
  tx: CompanyTx,
  { actor }: ImportGround,
  { leadId, reasons }: SheetRow & { readonly leadId: string },
): Promise<void> {
  const { companyId } = actor;
  const lead = await lockAnyLead(tx, companyId, leadId);
  if (lead === null) return;
  const filled = new Map(
    reasons.flatMap(({ reason, column, value }) =>
      reason === 'filled' && column !== undefined ? [[column, value] as const] : [],
    ),
  );
  const person = CUSTOMER_FIELDS.filter((name) => filled.has(name));
  if (person.length > 0) {
    await changeCustomer(
      tx,
      companyId,
      lead.customerId,
      Object.fromEntries(person.map((name) => [name, null])),
    );
  }
  const sale = Object.entries(LEAD_FIELDS).filter(([column]) => filled.has(column));
  const own = Object.entries(lead.own).filter(([id]) => !filled.has(`own.${id}`));
  const stageId = filled.get('stage');
  await changeLead(tx, companyId, leadId, {
    ...Object.fromEntries(sale.map(([, name]) => [name, null])),
    own: Object.fromEntries(own),
    ...(stageId === undefined
      ? {}
      : { stageId, outcome: 'open' as const, closedAt: null, lostReason: null }),
    ...nextVersion(lead, actor),
  });
  const house = (await sitesOf(tx, companyId, [lead.customerId])).find(
    ({ id }) => id === lead.siteId,
  );
  if (house === undefined) return;
  await changeSite(tx, companyId, house.id, {
    ...(filled.has('address') ? { address: {}, addressKey: null } : {}),
    ...(filled.has('roofType') ? { roofType: null } : {}),
    ...nextVersion(house, actor),
  });
  if (!filled.has('connection')) return;
  const [meter] = await connectionsOf(tx, companyId, [house.id]);
  if (meter !== undefined) await removeConnection(tx, meter);
}
