'use client';

import { useMotionValue, useSpring } from 'motion/react';
import type { Messages } from '../../../i18n/validate';
import { Film } from '../../_film/Film';
import { PartWords } from '../../_ui/Part';
import styles from './watch.module.css';

const whole = 100;
const front = 0.5;
const soft = { stiffness: 220, damping: 30 } as const;

/** The box turns under the finger. The hidden slider also gives it to the keyboard. */
export function BoxTurn({ words }: { words: Messages['Operations']['box'] }) {
  const place = useMotionValue(front);
  const position = useSpring(place, soft);
  return (
    <section className={styles.turn}>
      <Film
        film="box"
        position={position}
        still={front}
        label={words.picture}
        byHand
        className={styles.box}
      >
        <input
          type="range"
          min={0}
          max={whole}
          defaultValue={front * whole}
          aria-label={words.turn}
          onChange={(event) => place.set(Number(event.target.value) / whole)}
        />
      </Film>
      <PartWords words={words} />
    </section>
  );
}
