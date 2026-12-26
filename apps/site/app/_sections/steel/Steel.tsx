'use client';

import { type MotionValue, useTransform } from 'motion/react';
import type { Messages } from '../../../i18n/validate';
import { Film } from '../../_film/Film';
import { Marks } from '../../_film/Marks';
import { Pinned } from '../../_film/Pinned';
import { usePassed } from '../../_film/use-passed';
import { PartWords } from '../../_ui/Part';
import points from './points.json';
import styles from './steel.module.css';

type Words = Messages['Home']['steel'];
type Name = keyof Words['parts'];

const names = Object.keys(points) as Name[];
/** The frame stands whole for a moment, opens, and stays open while the names show. */
const stands = 0.08;
const isOpen = 0.8;

export function Steel({ words }: { words: Words }) {
  return (
    <Pinned screens={1.6} className={styles.part}>
      {(place) => (
        <>
          <PartWords words={words} />
          <Frame words={words} place={place} />
        </>
      )}
    </Pinned>
  );
}

function Frame({ words, place }: { words: Words; place: MotionValue<number> }) {
  const position = useTransform(place, [stands, isOpen], [0, 1]);
  const named = usePassed(place, isOpen);
  return (
    <Film film="steel" position={position} still={1} label={words.picture} className={styles.film}>
      <Marks
        film="steel"
        on={named}
        beside
        marks={names.map((id) => ({ id, words: words.parts[id], ...points[id] }))}
      />
    </Film>
  );
}
