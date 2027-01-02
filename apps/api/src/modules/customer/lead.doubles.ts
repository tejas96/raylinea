import type { LeadDouble } from '@raylinea/contracts';
import { addressKeyOf, emailKeyOf, placeOf } from '@raylinea/domain';
import type { CompanyTx } from '../../common/db/company-db';
import { memberNames } from '../../common/db/versions';
import type { Sight } from '../../common/deal/lead-sight.repository';
import { readLeads } from './lead.repository';
import { findDoubles, leadOfEach } from './lead-doubles.repository';

export interface LookedFor {
  readonly phone?: string | null;
  readonly phone2?: string | null;
  readonly email?: string | null;
  readonly address?: Readonly<Record<string, string>>;
  readonly customerId?: string;
}

/** Who is here already. Of one that the reader may not see only who has it is said, so that two do not work on one. */
export async function doublesOf(
  tx: CompanyTx,
  sight: Sight,
  { phone, phone2, email, address, customerId }: LookedFor,
): Promise<LeadDouble[]> {
  const found = await findDoubles(
    tx,
    sight.companyId,
    {
      phones: [phone, phone2].filter((each) => each != null),
      email: email == null || email === '' ? null : emailKeyOf(email),
      addressKey: address === undefined ? null : addressKeyOf(address),
    },
    customerId,
  );
  const leads = await leadOfEach(
    tx,
    sight.companyId,
    found.map((each) => each.customerId),
  );
  const seen = new Set(
    (
      await readLeads(
        tx,
        sight,
        leads.map(({ id }) => id),
      )
    ).map(({ lead }) => lead.id),
  );
  const names = await memberNames(
    tx,
    sight.companyId,
    leads.map(({ ownerId }) => ownerId),
  );
  return found.flatMap(({ customerId: id, by }) => {
    const lead = leads.find((each) => each.customerId === id);
    if (lead === undefined) return [];
    const maySee = seen.has(lead.id);
    return [
      {
        customerId: id,
        leadId: lead.id,
        by,
        name: maySee ? lead.name : null,
        place: maySee ? placeOf(lead.address) : null,
        stageId: maySee ? lead.stageId : null,
        ownerName: names.get(lead.ownerId ?? '') ?? null,
        maySee,
        isOpen: lead.outcome === 'open',
      },
    ];
  });
}
