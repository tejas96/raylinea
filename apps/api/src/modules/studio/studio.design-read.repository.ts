import { designScopeOf } from '@raylinea/domain';
import type { SQL } from 'drizzle-orm';
import { type LeadReader, leadScopeWhere } from '../crm/crm.public';

/**
 * Whether a design is the reader's to READ, by its lead (`designScopeOf`); a query applying it joins `lead`.
 * A change of the design never asks it: that locks the lead, which is narrower. A rate typed in its BOM does
 * ask it: who prices may not reach the lead.
 */
export function designReadWhere(reader: Pick<LeadReader, 'roles' | 'actorId'>): SQL {
  return leadScopeWhere(designScopeOf(reader.roles), reader.actorId);
}
