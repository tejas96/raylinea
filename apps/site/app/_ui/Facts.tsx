import styles from './facts.module.css';
import { Icon, type IconName } from './icons';
import { pairs } from './pairs';
import type { Tint } from './tints';

/** What stands before a line. Without a tint it takes the colour of its part. */
type Mark = { icon: IconName; tint?: Tint };
type Props = {
  items: string;
  small?: boolean;
  /** One for each line. Without them each line has a tick. */
  marks?: readonly Mark[];
  /** Nothing in the list works yet, so each line has an open ring in place of a tick. */
  later?: boolean;
  /** Two lines side by side on a large screen. */
  wide?: boolean;
};

/** A short list. The name is dark and its words are quiet, so the eye can run down the names. */
export function Facts({ items, small = false, marks, later = false, wide = false }: Props) {
  return (
    <ul className={styles.facts} data-small={small} data-wide={wide}>
      {pairs(items).map(({ name, words }, index) => {
        const mark = marks?.[index] ?? { icon: 'check' };
        return (
          <li key={name} data-tint={mark.tint}>
            {!small && (
              <i data-tick={mark.icon === 'check'} data-later={later}>
                {!later && <Icon name={mark.icon} />}
              </i>
            )}
            <strong>{name}</strong>
            {words && <span> {words}</span>}
          </li>
        );
      })}
    </ul>
  );
}
