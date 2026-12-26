import type { Messages } from '../../i18n/validate';
import { StatusBar } from '../_devices/Device';
import { pairs } from '../_ui/pairs';
import type { Tint } from '../_ui/tints';
import styles from './leads.module.css';

const tones: readonly Tint[] = ['lead', 'lead', 'lead', 'visit', 'visit', 'proposal', 'proposal'];

/** New leads on a phone, and the note about a number that is already there. */
export function LeadsScreen({ words }: { words: Messages['Screens']['leads'] }) {
  const tags = words.tags.split('\n');
  return (
    <div className={styles.screen} role="img" aria-label={words.label}>
      <StatusBar />
      <p className={styles.title}>{words.title}</p>
      <p className={styles.fresh}>{words.new}</p>
      <div className={styles.found}>
        <span aria-hidden="true">!</span>
        <p>
          <strong>{words.found}</strong>
          {words.foundLine}
        </p>
      </div>
      <ul>
        {pairs(words.people, '|').map(({ name, words: line }, index) => (
          <li key={name} data-tint={tones[index]}>
            <b>{name.slice(0, 1)}</b>
            <p>
              <strong>{name}</strong>
              {line}
            </p>
            <span>{tags[index]}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
