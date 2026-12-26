import { Intro } from '../../_ui/Intro';
import styles from './letter.module.css';

type Words = { heading: string; line: string; items: string; note?: string; contact: string };

/** A short page of plain sentences. */
export function Letter({ words }: { words: Words }) {
  return (
    <>
      <Intro heading={words.heading} line={words.line} />
      <div className={styles.letter}>
        <ul>
          {words.items.split('\n').map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        {words.note && <p>{words.note}</p>}
        <p>{words.contact}</p>
      </div>
    </>
  );
}
