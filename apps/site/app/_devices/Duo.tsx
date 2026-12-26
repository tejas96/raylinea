import type { ReactNode } from 'react';
import { Device } from './Device';
import styles from './duo.module.css';

type Props = {
  tablet: ReactNode;
  phone: ReactNode;
  /** The word that says these jobs are not real. */
  example: string;
  /** On a phone only a part of the tablet shows: its right side, where the studio has its numbers. */
  end?: boolean;
  /** The first picture of its page. */
  first?: boolean;
  /** `wall` is a sunny photo, `cool` is a calm coloured ground. */
  ground?: 'wall' | 'cool';
};

/** A tablet, and a phone in front of it, as one picture from edge to edge. */
export function Duo({ tablet, phone, example, end, first, ground = 'wall' }: Props) {
  return (
    <div className={styles.duo} data-ground={ground} data-end={end}>
      <Device kind="tablet" className={styles.tablet} first={first}>
        {tablet}
      </Device>
      <Device kind="phone" className={styles.phone} first={first}>
        {phone}
      </Device>
      <small className={styles.example}>{example}</small>
    </div>
  );
}
