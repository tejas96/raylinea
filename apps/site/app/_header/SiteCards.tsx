import type { SceneName } from '../_sections/hero/scene/files';
import styles from './cards.module.css';
import type { HeaderData } from './header-data';
import { sites, soonPages } from './menu-pages';

type Props = {
  data: HeaderData;
  /** Only the hero has the scenes. On another page a card goes there. */
  onScene?: (scene: SceneName) => void;
  small?: boolean;
};

/** The kinds of sites as picture cards. A press opens that scene behind the menu, or its page. */
export function SiteCards({ data, onScene, small = false }: Props) {
  return (
    <ul className={styles.cards} data-small={small}>
      {sites.map(({ name, line, picture }) => {
        const isPage = name === 'groundMount';
        const soon = isPage && soonPages.includes('GroundMount');
        const inside = (
          <>
            {/* biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture. */}
            <img src={picture} alt="" width={480} height={560} />
            {soon && <span className={styles.soon}>{data.words.soon}</span>}
            <span className={styles.cardText}>
              <b>{data.sites[name]}</b>
              <span>{data.words.pages[line]}</span>
            </span>
          </>
        );
        return (
          <li key={name}>
            {isPage || !onScene ? (
              <a
                className={styles.card}
                href={isPage ? data.paths.GroundMount : data.scenes[name]}
                aria-current={isPage && data.page === 'GroundMount' ? 'page' : undefined}
              >
                {inside}
              </a>
            ) : (
              <button type="button" className={styles.card} onClick={() => onScene(name)}>
                {inside}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
