import styles from './cards.module.css';
import { sites } from './menu-pages';
import type { SceneName } from './scene/files';
import type { HeroWords } from './words';

type Props = { words: HeroWords; onScene: (scene: SceneName) => void; small?: boolean };

/** The kinds of sites as picture cards. A press opens that scene behind the menu. */
export function SiteCards({ words, onScene, small = false }: Props) {
  const names = { ...words.scenes, groundMount: words.header.groundMount };
  return (
    <ul className={styles.cards} data-small={small}>
      {sites.map(({ name, line, picture, scene }) => (
        <li key={name}>
          <button
            type="button"
            className={styles.card}
            disabled={!scene}
            onClick={() => scene && onScene(scene)}
          >
            {/* biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture. */}
            <img src={picture} alt="" width={480} height={560} />
            {!scene && <span className={styles.soon}>{words.header.soon}</span>}
            <span className={styles.cardText}>
              <b>{names[name]}</b>
              <span>{words.pages[line]}</span>
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
