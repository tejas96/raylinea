import type { Messages } from '../../../i18n/validate';
import { AllIn } from '../../_ui/AllIn';
import { Facts } from '../../_ui/Facts';
import { tints } from '../../_ui/tints';
import styles from './papers.module.css';

type Props = { words: Messages['Papers']['soon']; soon: string; sign: string };

/** The papers that are not ready, in groups by the person who needs them. */
export function ComingPapers({ words, soon, sign }: Props) {
  return (
    <section className={styles.coming}>
      <span className={styles.soon}>{soon}</span>
      <h2>{words.title}</h2>
      <p>{words.line}</p>
      <AllIn label={words.all}>
        <div className={styles.groups}>
          {Object.values(words.groups).map(({ name, items }, index) => (
            <div key={name} data-tint={tints[index % tints.length]}>
              <h3>{name}</h3>
              <Facts items={items} small />
            </div>
          ))}
        </div>
      </AllIn>
      <p className={styles.sign}>{sign}</p>
    </section>
  );
}
