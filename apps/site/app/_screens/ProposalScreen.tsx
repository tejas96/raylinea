'use client';

import { useState } from 'react';
import type { Messages } from '../../i18n/validate';
import { example, exampleYear } from '../_brand/example';
import { rupees } from '../_brand/plans';
import { StatusBar } from '../_devices/Device';
import { noon, pictureAt } from '../_film/films';
import styles from './proposal.module.css';

/** The best month leaves room for its letter below. */
const tallest = 84;

/** The page that a customer gets by link. The visitor can press its button. */
export function ProposalScreen({ words }: { words: Messages['Screens']['proposal'] }) {
  const [accepted, setAccepted] = useState(false);
  return (
    <article className={styles.screen} aria-label={words.label}>
      <StatusBar light />
      {/* biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture. */}
      <img src={pictureAt('sun', 'wide', noon)} alt="" loading="lazy" className={styles.house} />
      <p className={styles.company}>
        <span aria-hidden="true" />
        {words.company}
      </p>
      <div className={styles.sheet}>
        <p className={styles.title}>{words.plan}</p>
        <p className={styles.size}>
          {words.place}
          <span>{words.size}</span>
        </p>
        <dl className={styles.bill}>
          <div data-bill="today">
            <dt>{words.today}</dt>
            <dd>{rupees(example.billToday)}</dd>
          </div>
          <div data-bill="after">
            <dt>{words.after}</dt>
            <dd>{rupees(example.billAfter)}</dd>
          </div>
        </dl>
        <div className={styles.power}>
          <p>
            {words.year}
            <strong>{exampleYear}</strong>
          </p>
          <ol aria-hidden="true">
            {example.months.map(({ letter, share }, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: two months can have the same letter.
              <li key={index}>
                <span style={{ height: `${share * tallest}%` }} />
                {letter}
              </li>
            ))}
          </ol>
        </div>
        <dl className={styles.money}>
          <div>
            <dt>{words.price}</dt>
            <dd>{rupees(example.price)}</dd>
          </div>
          <div>
            <dt>{words.back}</dt>
            <dd>{words.backTime}</dd>
          </div>
        </dl>
      </div>
      <div className={styles.answer} data-accepted={accepted}>
        <div aria-live="polite">
          {accepted && (
            <div className={styles.accepted}>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
              <strong>{words.accepted}</strong>
              <p>{words.thanks}</p>
            </div>
          )}
        </div>
        {/* One button for both, so the keyboard stays on it. */}
        <button
          type="button"
          className={accepted ? styles.again : styles.accept}
          onClick={() => setAccepted(!accepted)}
        >
          {accepted ? words.again : words.accept}
        </button>
      </div>
    </article>
  );
}
