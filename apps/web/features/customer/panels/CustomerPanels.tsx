'use client';
import { later } from '../../shared';
import { useCustomerPage } from '../page-state';
import { LeadPanels } from './LeadPanels';

const AskPapersPanel = later(() => import('./AskPapersPanel').then((file) => file.AskPapersPanel));
const HousePanel = later(() => import('./HousePanel').then((file) => file.HousePanel));
const ContactPanel = later(() => import('./ContactPanel').then((file) => file.ContactPanel));
const ConsentPanel = later(() => import('./ConsentPanel').then((file) => file.ConsentPanel));
const PrivacyPanel = later(() => import('./PrivacyPanel').then((file) => file.PrivacyPanel));
const SamePanel = later(() => import('./SamePanel').then((file) => file.SamePanel));

/** What opens beside the customer's page, one at a time. A later part hangs its panel in here. */
export function CustomerPanels() {
  const { customer, lead, panel, open, close } = useCustomerPage();
  const at = panel?.name;
  const site =
    customer.sites.find(({ id }) => id === (panel?.of ?? lead?.siteId)) ?? customer.sites[0];
  return (
    <>
      {lead === null ? null : (
        <>
          <LeadPanels lead={lead} at={at ?? null} onOpen={open} onClose={close} />
          <SamePanel open={at === 'same'} onClose={close} lead={lead} />
        </>
      )}
      {site === undefined ? null : <HousePanel open={at === 'house'} onClose={close} site={site} />}
      <ContactPanel open={at === 'contact'} onClose={close} contactId={panel?.of ?? null} />
      <AskPapersPanel open={at === 'askPapers'} onClose={close} />
      <ConsentPanel open={at === 'consent'} onClose={close} />
      <PrivacyPanel open={at === 'privacy'} onClose={close} />
    </>
  );
}
