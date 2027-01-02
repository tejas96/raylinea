'use client';
import type { UiLanguage } from '@raylinea/contracts';
import { useKnownMe, usePaperActs, usePapers } from '@raylinea/data/react';
import type { ContactChannel } from '@raylinea/domain';
import { paperText } from '@raylinea/i18n';
import { useWordsFor } from '@raylinea/i18n/react';
import { CheckboxGroup } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, useCheck, useDealNames } from '../../shared';
import { useCustomerPage } from '../page-state';
import { WRITTEN } from '../reach';
import { useReader } from '../words';
import { SendWords, type WordsToSend } from './SendWords';

interface AskPapersPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

/**
 * Asks for what is missing: the customer gets a page of their own on which they take the photos. Nothing
 * goes out by itself; the words stand in the chat or the mail, and a person sends them.
 */
export function AskPapersPanel({ open, onClose }: AskPapersPanelProps) {
  const { t, language, languages } = useReader();
  const names = useDealNames();
  const wordsFor = useWordsFor('toCustomer', 'deal', 'market');
  const company = useKnownMe()?.company ?? null;
  const { customer } = useCustomerPage();
  const read = usePapers(customer.id);
  const { ask } = usePaperActs();
  const check = useCheck<'types'>();
  const [typed, setTyped] = useState<readonly string[] | null>(null);
  const [made, setMade] = useState<WordsToSend | null>(null);
  const papers = read.kind === 'ready' ? read.value : [];
  const missing = papers.filter(({ state }) => state === 'missing' || state === 'asked');
  const chosen = typed ?? missing.filter(({ isUsual }) => isUsual).map(({ type }) => type);
  const close = () => {
    setTyped(null);
    setMade(null);
    ask.clear();
    onClose();
  };
  /** In the customer's own language, whatever the sender reads. */
  const wordsOf = async (link: string): Promise<WordsToSend> => {
    const theirs: UiLanguage = languages.find((each) => each === customer.language) ?? language;
    const words = await wordsFor(theirs);
    const reader = { t: words.t, marketWords: words.marketWords, pack: names.pack };
    const papersSaid = chosen.map((type) => paperText(reader, type)).join('\n');
    const values = { name: customer.name, company: company?.name ?? '', papers: papersSaid, link };
    return {
      link,
      subject: words.t('toCustomer.papersSubject', { company: values.company }),
      text: words.t('toCustomer.papers', values),
    };
  };
  const send = async () => {
    if (!check.passes([['types', chosen.length === 0 ? t('customer.papersNone') : null]])) return;
    const open = WRITTEN.filter((each) => customer.channels.includes(each));
    const channel: ContactChannel = open[0] ?? 'mail';
    const answer = await ask.run({ id: customer.id, types: [...chosen], channel });
    if (answer.kind === 'done') setMade(await wordsOf(answer.output.url));
  };
  return (
    <FormPanel
      open={open}
      title={t('customer.askPapers')}
      isDirty={typed !== null && made === null}
      isOut={ask.pending}
      failure={ask.failure}
      isOver={made !== null}
      act={made === null ? t('customer.makeLink') : t('customer.askOthers')}
      onSend={() => (made === null ? void send() : setMade(null))}
      onClose={close}
    >
      {made === null ? (
        <CheckboxGroup
          label={t('customer.whichPapers')}
          value={chosen}
          onChange={(types) => {
            check.forget('types');
            setTyped(types);
          }}
          error={check.errorOf('types')}
          options={papers
            .filter(({ name }) => name === null)
            .map(({ type }) => ({ value: type, label: names.paper(type) }))}
        />
      ) : (
        <SendWords words={made} />
      )}
    </FormPanel>
  );
}
