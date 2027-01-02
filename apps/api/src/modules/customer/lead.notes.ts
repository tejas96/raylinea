import type { EventType } from '@raylinea/domain';
import type { EventActor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { recordEvent } from '../../common/events/event.repository';
import { nameOfCustomer } from './customer.repository';
import type { LeadRow } from './lead.repository';

/** Writes what happened to a lead, under the name of its customer. */
export async function noteLead(
  tx: CompanyTx,
  actor: EventActor,
  { id, tenantId, customerId }: Pick<LeadRow, 'id' | 'tenantId' | 'customerId'>,
  type: Extract<EventType, `lead.${string}`>,
  more: Pick<Parameters<typeof recordEvent>[2], 'changes' | 'facts'> = {},
): Promise<void> {
  await recordEvent(tx, actor, {
    type,
    subject: { id, label: await nameOfCustomer(tx, tenantId, customerId) },
    customerId,
    leadId: id,
    ...more,
  });
}
