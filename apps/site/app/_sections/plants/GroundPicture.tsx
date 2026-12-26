import type { ReactNode } from 'react';
import { stillUrl, tallFilm } from '../../_film/films';
import styles from './ground.module.css';

/** One picture from edge to edge, and what comes in three lines below it. */
export function GroundPicture({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section>
      <picture className={styles.picture}>
        <source media={tallFilm} srcSet={stillUrl('ground-tall')} />
        <img src={stillUrl('ground')} alt={label} />
      </picture>
      <div className={styles.lines}>{children}</div>
    </section>
  );
}
