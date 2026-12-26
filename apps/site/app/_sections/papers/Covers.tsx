import type { Messages } from '../../../i18n/validate';
import { noon, pictureAt, stillUrl } from '../../_film/films';
import styles from './covers.module.css';

type Company = keyof Pick<Messages['Proposals']['covers'], 'one' | 'two' | 'three'>;

/** Three companies that do not exist, each with its own mark, colour and picture. */
const companies = [
  {
    name: 'one',
    picture: stillUrl('layout-more-tall'),
    mark: 'M4 15a5 5 0 0 1 1-9.9A7 7 0 0 1 18 7a4 4 0 0 1 1 8z',
  },
  {
    name: 'two',
    picture: pictureAt('sun', 'tall', noon),
    mark: 'M2 13 12 4l10 9-3 2-7-6-7 6zM8 15l4-3 4 3v5H8z',
  },
  {
    name: 'three',
    picture: pictureAt('rise', 'tall', 0),
    mark: 'M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12zM11 1h2v3h-2zM11 20h2v3h-2zM1 11h3v2H1zM20 11h3v2h-3z',
  },
] as const satisfies readonly { name: Company; picture: string; mark: string }[];

/** The same proposal for three companies, so a visitor sees that the look is their own. */
export function Covers({
  words,
  example,
}: {
  words: Messages['Proposals']['covers'];
  example: string;
}) {
  return (
    <>
      <ul className={styles.covers} data-tone aria-label={words.label}>
        {companies.map(({ name, picture, mark }) => (
          <li key={name} data-company={name}>
            <p>
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d={mark} />
              </svg>
              {words[name]}
            </p>
            {/* biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture. */}
            <img src={picture} alt="" loading="lazy" />
            <strong>{words.title}</strong>
          </li>
        ))}
      </ul>
      <small className={styles.example}>{example}</small>
    </>
  );
}
