import type { CSSProperties, ReactNode } from 'react';
import styles from './film.module.css';
import { tallCrop } from './films';

export type Mark = {
  id: string;
  x: number;
  y: number;
  words: ReactNode;
  /** A long one with a button in it. On a phone it stays inside the picture. */
  long?: boolean;
};

const whole = 100;
const middle = 0.6;

/**
 * Names on a picture. `x` and `y` are shares of the wide picture. The tall cut shows only its middle,
 * so each name also gets its place there.
 */
export function Marks({
  film,
  on,
  marks,
  beside = false,
}: {
  film: keyof typeof tallCrop;
  on: boolean;
  marks: readonly Mark[];
  /** The name stands beside its point and does not cover it. */
  beside?: boolean;
}) {
  const { from, share } = tallCrop[film];
  return (
    <ul className={styles.marks} data-on={on}>
      {marks.map(({ id, x, y, words, long }) => (
        <li
          key={id}
          data-long={long}
          data-side={beside ? (x > middle ? 'left' : 'right') : undefined}
          style={
            {
              '--x': `${x * whole}%`,
              '--tall-x': `${((x - from) / share) * whole}%`,
              top: `${y * whole}%`,
            } as CSSProperties
          }
        >
          {words}
        </li>
      ))}
    </ul>
  );
}
