'use client';
import type { UiLanguage } from '@raylinea/contracts';
import { useCustomerActs, useKnownMe, useLeadRules } from '@raylinea/data/react';
import { sourceText } from '@raylinea/i18n';
import { useWordsFor } from '@raylinea/i18n/react';
import { Button, Text } from '@raylinea/ui';
import { useState } from 'react';
import { useDealNames, useMoment, useSayFailure } from '../../shared';
import { useCustomerPage } from '../page-state';
import { useReader } from '../words';
import { SendWords, type WordsToSend } from './SendWords';

/** A person who came from a list has to hear that their data is here, from whom, and how long it stays. */
export function Informed() {
  const { t, language, languages } = useReader();
  const { dateOf } = useMoment();
  const sayFailure = useSayFailure();
  const names = useDealNames();
  const wordsFor = useWordsFor('toCustomer', 'deal', 'market');
  const company = useKnownMe()?.company?.name ?? '';
  const rules = useLeadRules();
  const { customer, lead } = useCustomerPage();
  const { informed } = useCustomerActs();
  const [made, setMade] = useState<WordsToSend | null>(null);
  const { informedAt, informBy } = customer;
  if (informedAt === null && informBy === null) return null;
  const make = async () => {
    const theirs: UiLanguage = languages.find((each) => each === customer.language) ?? language;
    const words = await wordsFor(theirs);
    const key = lead?.source ?? 'unknown';
    const own = names.choices.find((each) => each.list === 'source' && each.key === key);
    setMade({
      link: null,
      subject: words.t('toCustomer.informedSubject', { company }),
      text: words.t('toCustomer.informed', {
        name: customer.name,
        company,
        source: sourceText({ ...words, pack: names.pack }, { key, name: own?.name ?? null }),
        months: rules.kind === 'ready' ? (rules.value.keepMonths ?? 0) : 0,
      }),
    });
  };
  if (informedAt !== null) {
    return <Text color="secondary">{t('customer.toldOn', { day: dateOf(informedAt) })}</Text>;
  }
  return (
    <div className="flex flex-col gap-(--sp-4)">
      <Text>{t('customer.tellBy', { day: dateOf(informBy ?? '') })}</Text>
      {made === null ? null : <SendWords words={made} />}
      {customer.mayChange ? (
        <div className="flex flex-wrap gap-(--sp-2)">
          {made === null ? (
            <Button size="sm" variant="secondary" onClick={() => void make()}>
              {t('customer.makeTold')}
            </Button>
          ) : null}
          <Button
            size="sm"
            variant="ghost"
            loading={informed.pending}
            onClick={() => void informed.run({ id: customer.id, way: 'mail' }).then(sayFailure)}
          >
            {t('customer.haveTold')}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
