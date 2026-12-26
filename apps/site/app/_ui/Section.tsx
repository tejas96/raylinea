import type { ReactNode } from 'react';
import styles from './section.module.css';
import type { Tint } from './tints';

type Props = {
  title: string;
  line?: string;
  /** `warm` gives the part its own ground, to end a run of white ones. */
  ground?: 'plain' | 'warm';
  /** The colour of the marks in it. */
  tint?: Tint;
  /** Stands below the title and stays with it while the right side moves. */
  more?: ReactNode;
  children: ReactNode;
};

/** A title on the left and one thing on the right. On a phone they stand one below the other. */
export function Section({ title, line, ground = 'plain', tint, more, children }: Props) {
  return (
    <section className={styles.section} data-ground={ground} data-tint={tint}>
      <div className={styles.words}>
        <h2>{title}</h2>
        {line && <p>{line}</p>}
        {more && <div className={styles.more}>{more}</div>}
      </div>
      <div className={styles.body}>{children}</div>
    </section>
  );
}
