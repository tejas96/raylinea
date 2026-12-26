import type { Messages } from '../../../i18n/validate';
import { drawings } from './drawings';
import styles from './paper-row.module.css';

type Name = keyof typeof drawings;

const today: ReadonlySet<Name> = new Set(['proposal', 'bom', 'structure']);

/** The papers of one job side by side on a sunny table. Each one says if it is ready. */
export function PaperRow({ words }: { words: Messages['Papers']['row'] }) {
  return (
    <section className={styles.table} data-tone aria-label={words.label}>
      <ul>
        {(Object.keys(drawings) as Name[]).map((name) => (
          <li key={name}>
            <div className={styles.sheet}>{drawings[name]}</div>
            <p data-ready={today.has(name)}>
              {words[name]}
              <span>{today.has(name) ? words.now : words.soon}</span>
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
