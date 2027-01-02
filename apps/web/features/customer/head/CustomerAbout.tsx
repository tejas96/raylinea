'use client';
import type { Lead } from '@raylinea/contracts';
import { TextAct } from '@raylinea/ui';
import { AppLink, useDealNames, useMoment } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';

/** One line under the name: what kind of house, where, and by whom they are handled. */
export function CustomerAbout() {
  const t = useT();
  const { customer, lead, leads, open } = useCustomerPage();
  const names = useDealNames();
  const type = customer.type === null ? null : names.type(customer.type);
  const place = lead?.place ?? null;
  const where = () => {
    if (type !== null && place !== null) return t('customer.kindIn', { type, place });
    if (type !== null) return t('customer.kind', { type });
    return place === null ? null : t('customer.in', { place });
  };
  const others = leads.filter(({ id }) => id !== lead?.id);
  return (
    <p>
      {where()} {lead === null ? null : <Handler lead={lead} onGive={() => open('give')} />}
      {others.map((each) => (
        <OtherSale key={each.id} lead={each} />
      ))}
    </p>
  );
}

function Handler({ lead, onGive }: { readonly lead: Lead; readonly onGive: () => void }) {
  const t = useT();
  const said =
    lead.owner === null ? t('customer.nobody') : t('customer.handledBy', { who: lead.owner.name });
  if (!lead.mayGive) return said;
  return <TextAct onPress={onGive}>{said}</TextAct>;
}

/** Another wish of the same person: a shop after the house, or the one that came to nothing. */
function OtherSale({ lead }: { readonly lead: Lead }) {
  const t = useT();
  const names = useDealNames();
  const { dayOf } = useMoment();
  return (
    <>
      {' '}
      <AppLink href={`/customers/${lead.customer.id}?lead=${lead.id}`}>
        {t('customer.otherSale', {
          stage: names.stageName(lead.stageId),
          day: dayOf(lead.arrivedAt, 'inText'),
        })}
      </AppLink>
    </>
  );
}
