'use client';

import { useMemo, useState } from 'react';
import type { Messages } from '../../../i18n/validate';
import { Earth, type Site } from '../../_earth/Earth';
import styles from './plants.module.css';

type Words = Messages['Operations']['earth'];
type State = 'runs' | 'stopped' | 'visit' | 'silent';
type Name = keyof Words['sites'];

/** Example plants over the world. None of them is a real customer. */
const plants: readonly { id: Name; state: State; latitude: number; longitude: number }[] = [
  { id: 'house', state: 'runs', latitude: 61, longitude: 9 },
  { id: 'school', state: 'stopped', latitude: 19, longitude: 74 },
  { id: 'mill', state: 'runs', latitude: -33, longitude: 150 },
  { id: 'farm', state: 'silent', latitude: 38, longitude: -99 },
  { id: 'port', state: 'visit', latitude: -23, longitude: -46 },
];

export function Plants({ words, example }: { words: Words; example: string }) {
  const [chosen, setChosen] = useState<{ id: Name }>({ id: 'port' });
  const sites = useMemo<Site[]>(
    () =>
      plants.map(({ id, state, latitude, longitude }) => ({
        id,
        latitude,
        longitude,
        mark: (
          <span className={styles.mark} data-state={state}>
            <span>{words.sites[id]}</span>
          </span>
        ),
      })),
    [words],
  );
  return (
    <section className={styles.part}>
      <div className={styles.earth}>
        <Earth sites={sites} chosen={chosen} label={words.picture} />
        <small className={styles.example}>{example}</small>
      </div>
      <ul className={styles.list} aria-label={words.list}>
        {plants.map(({ id, state }) => (
          <li key={id}>
            <button type="button" aria-pressed={id === chosen.id} onClick={() => setChosen({ id })}>
              <strong>{words.sites[id]}</strong>
              <span data-state={state}>{words[state]}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
