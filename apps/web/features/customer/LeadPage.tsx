'use client';
import { useLead } from '@raylinea/data/react';
import { Button } from '@raylinea/ui';
import { PageMessage, useGo } from '../shared';
import { Page } from '../shell';
import { CustomerPage } from './CustomerPage';
import { useT } from './words';

/** A link to a sale opens the page of its customer: a notice, a to-do and a search result know the sale. */
export function LeadPage({ id }: { readonly id: string }) {
  const t = useT();
  const go = useGo();
  const lead = useLead(id);
  if (lead.kind === 'ready') return <CustomerPage id={lead.value.customer.id} leadId={id} />;
  const isGone = lead.kind === 'failed' && lead.failure === 'gone';
  return (
    <Page
      title={t('customer.one')}
      above={[{ label: t('page.leads'), href: '/leads' }]}
      page="leads"
    >
      {lead.kind === 'failed' ? (
        <PageMessage
          glyph="user"
          title={isGone ? t('customer.gone') : t('customer.failed')}
          message={isGone ? t('customer.goneWhat') : t('customer.failedWhat')}
          act={<Button onClick={() => go('/leads')}>{t('customer.toLeads')}</Button>}
        />
      ) : null}
    </Page>
  );
}
