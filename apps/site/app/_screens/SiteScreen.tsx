import type { Messages } from '../../i18n/validate';
import { StatusBar } from '../_devices/Device';
import { type FilmName, pictureUrl } from '../_film/films';
import styles from './site.module.css';

const photos: readonly { film: FilmName; place: number }[] = [
  { film: 'steel', place: 0 },
  { film: 'build', place: 20 },
  { film: 'wire', place: 0 },
];

/** The site team's phone: a photo for each piece of work, and the one that is still open. */
export function SiteScreen({ words }: { words: Messages['Screens']['site'] }) {
  return (
    <div className={styles.screen} role="img" aria-label={words.label}>
      <StatusBar />
      <p className={styles.step}>{words.step}</p>
      <p className={styles.title}>{words.title}</p>
      <div className={styles.bar}>
        <i />
        <span>{words.done}</span>
      </div>
      <ul>
        {words.photos.split('\n').map((name, index) => {
          const { film, place } = photos[index] ?? { film: 'build', place: 0 };
          return (
            <li key={name}>
              {/* biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture. */}
              <img src={pictureUrl(film, 'tall', place)} alt="" loading="lazy" />
              <strong>{name}</strong>
            </li>
          );
        })}
        <li data-open>
          <span aria-hidden="true">+</span>
          <strong>{words.open}</strong>
          <small>{words.openLine}</small>
        </li>
      </ul>
      <p className={styles.action}>{words.action}</p>
    </div>
  );
}
