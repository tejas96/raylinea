'use client';
import { useSignInHelp } from '@raylinea/data/react';
import type { Translate } from '@raylinea/i18n';
import { useRich, useT } from '@raylinea/i18n/react';
import { Accordion, Button, PageHead, SearchField, Text, TextLink } from '@raylinea/ui';
import { useState } from 'react';
import { AppLink, fitsTyped, type HelpQuestion, useHelp, useTour } from '../shared';
import { KeyList, Page } from '../shell';

/** Short answers to what people ask in their first days, and what the keyboard does, side by side. */
export function HelpPage({ opened }: { opened: string | null }) {
  const t = useT();
  const tour = useTour();
  return (
    <Page title={t('help.title')}>
      <PageHead
        title={t('help.title')}
        act={
          <Button variant="secondary" onClick={tour.start}>
            {t('home.showMe')}
          </Button>
        }
      />
      <div className="grid items-start gap-(--sp-12) lg:grid-cols-[minmax(0,1fr)_--spacing(80)]">
        <Questions key={opened} opened={opened} />
        {/* A phone has no keys to press. */}
        <section className="flex flex-col gap-(--sp-2) pointer-coarse:hidden">
          <Text as="h2" variant="heading">
            {t('shell.keys')}
          </Text>
          <KeyList />
        </section>
      </div>
    </Page>
  );
}

/** The questions that say it themselves come before the ones that only speak of it. */
function fitting(typed: string, all: readonly HelpQuestion[], t: Translate) {
  const isNamed = ({ ask }: HelpQuestion) => fitsTyped(typed, ask(t));
  const speaksOfIt = ({ ask, answer, finds }: HelpQuestion) =>
    fitsTyped(typed, ask(t), `${finds(t)} ${answer(t)}`);
  return [
    ...all.filter(isNamed),
    ...all.filter((question) => !isNamed(question) && speaksOfIt(question)),
  ];
}

function Questions({ opened }: { opened: string | null }) {
  const t = useT();
  const [typed, setTyped] = useState('');
  const questions = useHelp();
  const isAsked = typed.trim() !== '';
  const found = isAsked ? fitting(typed, questions, t) : questions;
  // Who types reads the first answer at once; who comes from the search, the one they chose there.
  const open = isAsked ? found[0]?.key : opened;
  return (
    <section aria-label={t('help.questions')} className="flex flex-col gap-(--sp-4)">
      <SearchField
        placeholder={t('help.search')}
        value={typed}
        onChange={setTyped}
        onClear={() => setTyped('')}
      />
      {found.length === 0 ? (
        <Text color="secondary">{t('help.none', { query: typed.trim() })}</Text>
      ) : (
        <Accordion
          key={found.map(({ key }) => key).join(' ')}
          level={2}
          startOpen={open == null ? undefined : [open]}
          rows={found.map((question) => ({
            key: question.key,
            title: question.ask(t),
            body: <Answer question={question} />,
          }))}
        />
      )}
      <WriteToUs />
    </section>
  );
}

function Answer({ question: { answer, place } }: { question: HelpQuestion }) {
  const t = useT();
  return (
    <div className="flex flex-col items-start gap-(--sp-2)">
      <span>{answer(t)}</span>
      <AppLink href={place.href}>{t('help.open', { page: place.label(t) })}</AppLink>
    </div>
  );
}

/** Who runs this installation. Where nobody gave an address, no line says that there is one. */
function WriteToUs() {
  const rich = useRich();
  const help = useSignInHelp();
  const email = help.kind === 'ready' ? help.value.supportEmail : null;
  if (email === null) return null;
  return (
    <Text color="secondary">
      {rich('help.write', {
        email,
        link: (words) => <TextLink href={`mailto:${email}`}>{words}</TextLink>,
      })}
    </Text>
  );
}
