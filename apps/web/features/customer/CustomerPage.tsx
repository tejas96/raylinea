'use client';
import type { Customer, Lead } from '@raylinea/contracts';
import { useCustomer, useLeadsOf } from '@raylinea/data/react';
import { Button, PartWait, ReadFrame, RecordPage, RecordWait, Tabs, WayLine } from '@raylinea/ui';
import dynamic from 'next/dynamic';
import { Suspense } from 'react';
import { nextTurn, PageMessage, useGo, useWayFacts } from '../shared';
import { Page } from '../shell';
import { CustomerAbout } from './head/CustomerAbout';
import { CustomerActs } from './head/CustomerActs';
import { WalkOn } from './head/WalkOn';
import { NextPlace } from './next/NextPlace';
import { Overview } from './overview/Overview';
import { CustomerPageProvider, useCustomerPage } from './page-state';
import { CustomerPanels } from './panels/CustomerPanels';
import { usePageState } from './use-page-state';
import { useWalk } from './walk';
import { useT } from './words';

const TimelinePart = dynamic(() =>
  nextTurn(import('./timeline/TimelinePart')).then((file) => file.TimelinePart),
);
const PapersPart = dynamic(() =>
  nextTurn(import('./papers/PapersPart')).then((file) => file.PapersPart),
);

interface CustomerPageProps {
  readonly id: string;
  /** The sale that a link named. */
  readonly leadId?: string | null;
}

/** **A customer and the sale with them**: the line, the one next step, and then all that is known. */
export function CustomerPage({ id, leadId = null }: CustomerPageProps) {
  const t = useT();
  const go = useGo();
  const customer = useCustomer(id);
  const leads = useLeadsOf(id);
  const isGone = customer.kind === 'failed' && customer.failure === 'gone';
  const walk = useWalk(id);
  const above = [{ label: t('page.leads'), href: `/leads${walk?.address ?? ''}` }];
  const title = customer.kind === 'ready' ? nameOf(customer.value, t('customer.cleared')) : '';
  return (
    <Page title={title === '' ? t('customer.one') : title} above={above} page="leads">
      {isGone ? (
        <PageMessage
          glyph="user"
          title={t('customer.gone')}
          message={t('customer.goneWhat')}
          act={<Button onClick={() => go('/leads')}>{t('customer.toLeads')}</Button>}
        />
      ) : (
        <ReadFrame read={customer} isNone={() => false} empty={null} failed={t('customer.failed')}>
          {(known) =>
            known === null ? (
              <RecordWait />
            ) : (
              <Known
                key={known.id}
                customer={known}
                leads={leads.kind === 'ready' ? leads.value : NO_LEADS}
                leadId={leadId}
              />
            )
          }
        </ReadFrame>
      )}
    </Page>
  );
}

const NO_LEADS: readonly Lead[] = [];
const nameOf = ({ name }: Customer, cleared: string) => (name === '' ? cleared : name);

interface KnownProps {
  readonly customer: Customer;
  readonly leads: readonly Lead[];
  readonly leadId: string | null;
}

function Known({ customer, leads, leadId }: KnownProps) {
  const t = useT();
  const state = usePageState({ customer, leads, leadId });
  const { lead } = state;
  return (
    <CustomerPageProvider value={state}>
      <RecordPage
        title={nameOf(customer, t('customer.cleared'))}
        above={<WalkOn customerId={customer.id} />}
        about={<CustomerAbout />}
        acts={<CustomerActs />}
        line={lead === null ? undefined : <SaleLine lead={lead} />}
        next={lead === null ? undefined : <NextPlace lead={lead} />}
      >
        <Parts />
      </RecordPage>
      <CustomerPanels />
    </CustomerPageProvider>
  );
}

function SaleLine({ lead }: { readonly lead: Lead }) {
  const t = useT();
  const factsOf = useWayFacts();
  return (
    <WayLine {...factsOf(lead.way)} label={t('customer.wayOf', { name: lead.customer.name })} />
  );
}

/** The parts of the page. A later part of the product adds its tab here: a quote, a project, the money. */
function Parts() {
  const t = useT();
  const { part, setPart } = useCustomerPage();
  return (
    <Tabs
      label={t('customer.parts')}
      items={[
        { key: 'overview', label: t('customer.overview') },
        { key: 'timeline', label: t('customer.timeline') },
        { key: 'papers', label: t('customer.papers') },
      ]}
      value={part}
      onChange={setPart}
    >
      {(key) => (
        <div className="pt-(--sp-6)">
          <Suspense fallback={<PartWait />}>
            {key === 'overview' ? <Overview /> : null}
            {key === 'timeline' ? <TimelinePart /> : null}
            {key === 'papers' ? <PapersPart /> : null}
          </Suspense>
        </div>
      )}
    </Tabs>
  );
}
