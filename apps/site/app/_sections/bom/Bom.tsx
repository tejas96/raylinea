import type { Messages } from '../../../i18n/validate';
import { pictureAt, tallFilm } from '../../_film/films';
import { ButtonLink } from '../../_ui/button';
import { Facts } from '../../_ui/Facts';
import { PartWords } from '../../_ui/Part';
import styles from './bom.module.css';

type Words = Messages['Home']['bom'];

const marks = [
  { icon: 'layers', tint: 'lead' },
  { icon: 'cube', tint: 'visit' },
  { icon: 'link', tint: 'handover' },
] as const;

/** Every part of the example house in one picture, and its three groups beside it. */
export function Bom({ words, action }: { words: Words; action: string }) {
  return (
    <section className={styles.part}>
      <div className={styles.words}>
        <PartWords words={words} />
        <Facts items={words.groups} marks={marks} />
        <ButtonLink href={action} variant="quiet" size="large">
          {words.action}
        </ButtonLink>
      </div>
      <picture data-tone>
        <source media={tallFilm} srcSet={pictureAt('parts', 'tall', 0)} />
        <img src={pictureAt('parts', 'wide', 0)} alt={words.picture} loading="lazy" />
      </picture>
    </section>
  );
}
