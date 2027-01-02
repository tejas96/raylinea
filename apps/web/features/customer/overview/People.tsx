'use client';
import { type Fact, FactList, useFormat } from '@raylinea/ui';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';

/** Who else speaks for them: a spouse, a caretaker, the one who pays. */
export function People() {
  const t = useT();
  const format = useFormat();
  const { customer, fact, setFact, open } = useCustomerPage();
  if (customer.contacts.length === 0) return null;
  const facts = customer.contacts.map(
    ({ id, name, role, phone, email }): Fact => ({
      key: id,
      label: role === null ? t('customer.contact') : t('customer.ownName', { name: role }),
      value: (
        <>
          <span className="block">{name}</span>
          {phone === null ? null : (
            <span dir="ltr" className="block text-muted-foreground">
              {format.phone(phone)}
            </span>
          )}
          {email === null ? null : <span className="block text-muted-foreground">{email}</span>}
        </>
      ),
      onPress: customer.mayChange ? () => open('contact', id) : undefined,
    }),
  );
  return <FactList title={t('customer.people')} facts={facts} at={fact} onAt={setFact} />;
}
