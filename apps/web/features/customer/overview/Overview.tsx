'use client';
import { useAccess } from '@raylinea/data/react';
import { PageColumns } from '@raylinea/ui';
import { CustomerTasks } from '../../tasks';
import { useCustomerPage } from '../page-state';
import { ContactFacts } from './ContactFacts';
import { HouseFacts } from './HouseFacts';
import { LastTalks } from './LastTalks';
import { PaperNames } from './PaperNames';
import { People } from './People';
import { PowerFacts } from './PowerFacts';
import { SaleFacts } from './SaleFacts';
import { useCustomerForm } from './use-customer-form';

/** All that is known: what was said, what the sale is about, and beside it the person and the house. */
export function Overview() {
  const { customer, lead } = useCustomerPage();
  const { can, sees } = useAccess();
  const form = useCustomerForm(customer);
  const site = customer.sites.find(({ id }) => id === lead?.siteId) ?? customer.sites[0];
  return (
    <PageColumns
      head={null}
      aside={
        <>
          <ContactFacts form={form} />
          <People />
          {site === undefined ? null : <HouseFacts key={site.id} site={site} />}
          {site?.connections.map((connection, at) => (
            <PowerFacts
              key={connection.id}
              site={site}
              connection={connection}
              isFirst={at === 0}
            />
          ))}
        </>
      }
    >
      <div className="flex flex-col gap-(--sp-12)">
        <LastTalks />
        {sees('tasks') && can('task.use') ? <CustomerTasks customerId={customer.id} /> : null}
        {lead === null ? null : <SaleFacts key={lead.id} lead={lead} person={form} />}
        {customer.names === null ? null : <PaperNames names={customer.names} form={form} />}
      </div>
    </PageColumns>
  );
}
