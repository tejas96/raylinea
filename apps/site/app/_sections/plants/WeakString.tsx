import type { Messages } from '../../../i18n/validate';
import styles from './weak-string.module.css';

const strings = 26;
const panelsInString = 32;
const weak = 13;
const wide = 20;
const tall = 34;
const gap = 14;
const edge = 40;
const seam = 1.5;

/** A very large roof as a drawing: each line is one string, and one of them is weak. */
export function WeakString({ words }: { words: Messages['Operations']['string'] }) {
  const height = panelsInString * wide + edge * 2;
  const width = strings * (tall + gap) + edge * 2;
  return (
    <figure className={styles.roof}>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={words.picture}>
        <defs>
          <pattern id="string" width={tall + gap} height={wide} patternUnits="userSpaceOnUse">
            <rect width={tall} height={wide - seam} rx="1" />
          </pattern>
        </defs>
        <g transform={`translate(${edge} ${edge})`}>
          <rect
            className={styles.panels}
            width={strings * (tall + gap)}
            height={panelsInString * wide}
            fill="url(#string)"
          />
          <rect
            className={styles.weak}
            x={weak * (tall + gap)}
            width={tall}
            height={panelsInString * wide}
            rx="2"
          />
        </g>
      </svg>
      <figcaption>{words.weak}</figcaption>
    </figure>
  );
}
