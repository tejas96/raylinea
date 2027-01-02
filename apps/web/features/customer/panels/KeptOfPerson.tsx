'use client';
import { useDataRequestActs, useKeptData } from '@raylinea/data/react';
import { Button, Input, Text } from '@raylinea/ui';
import { useState } from 'react';
import { saveFile } from '../../../lib/save-file';
import { Failure, useSayFailure } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useT } from '../words';

/** In the order in which a person asks for them. */
const KINDS = ['leads', 'sites', 'talks', 'notes', 'papers', 'files', 'tasks', 'consents'] as const;

/** All that is kept of one person: to hand it over, or to take it away for good. */
export function KeptOfPerson({ onGone }: { readonly onGone: () => void }) {
  const t = useT();
  const sayFailure = useSayFailure();
  const { customer } = useCustomerPage();
  const kept = useKeptData(customer.id);
  const { take, clear } = useDataRequestActs();
  const [isClearing, setClearing] = useState(false);
  const [name, setName] = useState('');
  if (kept.kind !== 'ready') return null;
  const save = async () => {
    const answer = await take.run(customer.id);
    if (sayFailure(answer) && answer.kind === 'done') {
      saveFile(`${customer.name}.json`, answer.output, 'application/json;charset=utf-8');
    }
  };
  const wipe = async () => {
    if ((await clear.run({ id: customer.id, name })).kind === 'done') onGone();
  };
  const named = KINDS.flatMap((what) =>
    kept.value.filter((each) => each.what === what).map((each) => ({ ...each, what })),
  );
  const goes = named.filter(({ stays }) => !stays);
  const stays = named.filter((each) => each.stays);
  return (
    <section className="flex flex-col gap-(--sp-4)">
      <Text as="h3" variant="heading">
        {t('customer.kept')}
      </Text>
      <ul className="flex flex-col gap-(--sp-1) text-sm text-foreground">
        {goes.map(({ what, count }) => (
          <li key={what}>{t(`keptData.${what}`, { count })}</li>
        ))}
      </ul>
      {stays.length === 0 ? null : (
        <div className="flex flex-col gap-(--sp-1) text-sm">
          <span className="text-muted-foreground">{t('customer.staysByLaw')}</span>
          <ul className="flex flex-col gap-(--sp-1) text-foreground">
            {stays.map(({ what, count }) => (
              <li key={what}>{t(`keptData.${what}`, { count })}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="flex flex-wrap gap-(--sp-2)">
        <Button size="sm" variant="secondary" loading={take.pending} onClick={() => void save()}>
          {t('customer.takeAll')}
        </Button>
        {isClearing ? null : (
          <Button size="sm" variant="ghost" onClick={() => setClearing(true)}>
            {t('customer.clear')}
          </Button>
        )}
      </div>
      {isClearing ? (
        <div className="flex flex-col gap-(--sp-3)">
          <Text>{t('customer.clearWhat')}</Text>
          <Input
            label={t('customer.clearName', { name: customer.name })}
            value={name}
            onChange={setName}
          />
          <Failure of={clear.failure} />
          <div className="flex flex-wrap gap-(--sp-2)">
            <Button
              variant="destructive"
              loading={clear.pending}
              disabled={name.trim() !== customer.name.trim()}
              disabledReason={t('customer.clearNameFirst')}
              onClick={() => void wipe()}
            >
              {t('customer.clearNow')}
            </Button>
            <Button variant="ghost" onClick={() => setClearing(false)}>
              {t('customer.keep')}
            </Button>
          </div>
        </div>
      ) : null}
    </section>
  );
}
