'use client';

import { useEffect, useId, useState } from 'react';
import type { Messages } from '../../../i18n/validate';
import { type DemoTopic, demoTopics, pages, parseSelection } from '../../../routing/links';
import { facts } from '../../_brand/facts';
import { planFor, sizeText } from '../../_brand/plans';
import { Button, ButtonLink } from '../../_ui/button';
import { ChoiceGroup } from '../../_ui/choice-group';
import styles from './demo.module.css';

type Words = Messages['Demo'];
type Place = 'india' | 'other';
/** A thing that is not ready, and that the visitor wants to hear about. */
export type News = keyof Words['news']['wishes'];
const nothing = {
  name: '',
  company: '',
  phone: '',
  site: '',
  country: '',
  time: '',
  contact: '',
};
type Answers = typeof nothing;
const copiedFor = 2_000;

/** What the visitor sends. An empty answer leaves no empty line behind. */
function written(hello: string, wish: string, lines: readonly (readonly [string, string])[]) {
  return [
    `${hello} ${wish}`,
    ...lines.flatMap(([label, value]) => (value.trim() ? [`${label}: ${value.trim()}`] : [])),
  ].join('\n');
}

function demoMessage(words: Words, place: Place, topic: DemoTopic, size: string, answers: Answers) {
  const kw = Number(size);
  const inIndia = place === 'india';
  const demo = topic === 'price' && size ? words.topics.price : words.topics.roof;
  const wish = topic === 'price' || inIndia ? demo : words.sample;
  return written(words.hello, wish.replace('{size}', planFor(kw) ? sizeText(kw) : words.beyond), [
    [words.name, answers.name],
    [words.company, answers.company],
    [words.phone, answers.phone],
    inIndia ? [words.site, answers.site] : [words.country, answers.country],
    [words.time, answers.time],
  ]);
}

/** Writes a message for the visitor's own mail or chat app. The site keeps and sends nothing. */
export function DemoForm({ words, news }: { words: Words; news?: News }) {
  const id = useId();
  const [place, setPlace] = useState<Place>('india');
  const [answers, setAnswers] = useState(nothing);
  const [asked, setAsked] = useState<{ topic: DemoTopic; size: string }>({
    topic: 'roof',
    size: '',
  });
  const [copy, setCopy] = useState<'done' | 'failed'>();

  // The page is a plain file, so only the browser knows what stands behind the "?".
  useEffect(() => {
    const { topic, size } = parseSelection(pages.Demo, new URLSearchParams(location.search));
    setAsked({ topic: demoTopics.find((name) => name === topic) ?? 'roof', size });
  }, []);
  useEffect(() => {
    if (copy !== 'done') return;
    const timer = setTimeout(() => setCopy(undefined), copiedFor);
    return () => clearTimeout(timer);
  }, [copy]);

  const message = news
    ? written(words.hello, words.news.wishes[news], [
        [words.name, answers.name],
        [words.news.contact, answers.contact],
      ])
    : demoMessage(words, place, asked.topic, asked.size, answers);
  const text = encodeURIComponent(message);

  // A browser can refuse, and an old one has no clipboard at all.
  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(message);
      setCopy('done');
    } catch {
      setCopy('failed');
    }
  }

  function field(key: keyof Answers, label: string, hint?: string, autoComplete?: string) {
    return (
      <label className={styles.field} htmlFor={`${id}-${key}`}>
        {label}
        {hint && <small>{hint}</small>}
        <input
          id={`${id}-${key}`}
          type={key === 'phone' ? 'tel' : 'text'}
          value={answers[key]}
          autoComplete={autoComplete ?? 'off'}
          onChange={(event) => setAnswers({ ...answers, [key]: event.target.value })}
        />
      </label>
    );
  }

  return (
    <form className={styles.form} onSubmit={(event) => event.preventDefault()}>
      {news ? (
        <>
          {field('name', words.name, undefined, 'name')}
          {field('contact', words.news.contact)}
        </>
      ) : (
        <>
          <fieldset className={styles.field}>
            <legend>{words.where}</legend>
            <ChoiceGroup
              label={words.where}
              value={place}
              choices={[
                { value: 'india', label: words.india },
                { value: 'other', label: words.other },
              ]}
              onChoose={setPlace}
            />
          </fieldset>
          {place === 'other' && <p className={styles.other}>{words.otherLine}</p>}
          <div className={styles.pair}>
            {field('name', words.name, undefined, 'name')}
            {field('company', words.company, undefined, 'organization')}
          </div>
          {place === 'india'
            ? field('site', words.site, words.siteHint)
            : field('country', words.country, undefined, 'country-name')}
          <div className={styles.pair}>
            {field('phone', words.phone, words.phoneHint, 'tel')}
            {field('time', words.time, words.timeHint)}
          </div>
        </>
      )}

      <div className={styles.message}>
        <h2>{words.message}</h2>
        <p>{message}</p>
      </div>
      <div className={styles.send}>
        {facts.calendar && !news && (
          <ButtonLink href={facts.calendar} size="large">
            {words.calendar}
          </ButtonLink>
        )}
        {facts.whatsapp && (
          <ButtonLink href={`https://wa.me/${facts.whatsapp}?text=${text}`} size="large">
            {words.whatsapp}
          </ButtonLink>
        )}
        <ButtonLink
          href={`mailto:${facts.email}?subject=${encodeURIComponent(news ? words.news.subjects[news] : words.subject)}&body=${text}`}
          size="large"
          variant={(facts.calendar && !news) || facts.whatsapp ? 'quiet' : 'default'}
        >
          {words.email}
        </ButtonLink>
        <Button size="large" variant="quiet" onClick={copyMessage}>
          <span aria-live="polite">{copy === 'done' ? words.copied : words.copy}</span>
        </Button>
      </div>
      <p className={styles.address} aria-live="polite">
        {copy === 'failed' && <strong>{words.notCopied}</strong>}
        {words.write} <a href={`mailto:${facts.email}`}>{facts.email}</a>
      </p>
      <p className={styles.saves}>{words.saves}</p>
    </form>
  );
}
