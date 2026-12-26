'use client';

import type { MotionValue } from 'motion/react';
import { type CSSProperties, type ReactNode, useRef } from 'react';
import styles from './film.module.css';
import { useScrollPlace } from './use-scroll-place';

type Props = {
  /** How long the part stays, in screens. */
  screens: number;
  className?: string;
  children: (place: MotionValue<number>) => ReactNode;
};

const screen = 100;

/** The part stays on the screen while the scroll moves its picture. With less motion it just stands. */
export function Pinned({ screens, className, children }: Props) {
  const part = useRef<HTMLElement>(null);
  const place = useScrollPlace(part, ['start start', 'end end']);
  return (
    <section
      ref={part}
      className={styles.pinned}
      style={{ '--long': `${screens * screen}svh` } as CSSProperties}
    >
      <div className={className}>{children(place)}</div>
    </section>
  );
}
