'use client';

import { useTransform } from 'motion/react';
import { useRef, useState } from 'react';
import type { Messages } from '../../../i18n/validate';
import { Film } from '../../_film/Film';
import { Marks } from '../../_film/Marks';
import { usePassed } from '../../_film/use-passed';
import { useScrollPlace } from '../../_film/use-scroll-place';
import { PartWords } from '../../_ui/Part';
import points from './points.json';
import styles from './power.module.css';

type Words = Messages['Home']['power'];
type Name = keyof Words['parts'];

const names = Object.keys(points.parts) as Name[];
/** The light starts when the wall is on the screen, and it reaches the meter before the wall leaves. */
const starts = 0.1;
const arrives = 0.5;

export function Power({ words }: { words: Words }) {
  const part = useRef<HTMLElement>(null);
  const place = useScrollPlace(part, ['start end', 'end start']);
  const position = useTransform(place, [starts, arrives], [0, 1]);
  const lit = usePassed(place, arrives);
  const [fixed, setFixed] = useState(false);
  return (
    <section className={styles.part}>
      <PartWords words={words} size="big" />
      <section ref={part} className={styles.wall}>
        <Film
          film="wire"
          position={position}
          still={1}
          label={words.picture}
          className={styles.film}
        >
          <Marks
            film="wire"
            on={lit}
            marks={[
              ...names.map((id) => ({ id, words: words.parts[id], ...points.parts[id] })),
              {
                id: 'fault',
                long: true,
                ...points.fault,
                words: (
                  <button
                    type="button"
                    className={styles.fault}
                    data-fixed={fixed}
                    onClick={() => setFixed(true)}
                  >
                    <span aria-hidden="true">{fixed ? '✓' : '!'}</span>
                    {fixed ? words.fixed : words.fault}
                    {!fixed && <strong>{words.fix}</strong>}
                  </button>
                ),
              },
            ]}
          />
        </Film>
      </section>
    </section>
  );
}
