import type { ReactNode } from 'react';
import { Facts } from '../_ui/Facts';
import type { Tint } from '../_ui/tints';
import { Device } from './Device';
import styles from './show.module.css';

type Props = {
  words: { title: string; line?: string; items: string };
  /** The colour of the step that this part is about. */
  tone: Tint;
  /** The word that says this job is not real. */
  example: string;
  /** It does not work yet. */
  later?: boolean;
  /** The phone stands on the left side. */
  flip?: boolean;
  children: ReactNode;
};

/** One thing the app does: its words, and a phone that shows it on a ground of its own colour. */
export function Show({ words, tone, example, later, flip = false, children }: Props) {
  return (
    <section className={styles.show} data-tint={tone} data-flip={flip}>
      <div className={styles.words}>
        <h2>{words.title}</h2>
        {words.line && <p>{words.line}</p>}
        <Facts items={words.items} later={later} />
      </div>
      <div className={styles.ground}>
        <Device kind="phone" className={styles.phone}>
          {children}
        </Device>
        <small>{example}</small>
      </div>
    </section>
  );
}
