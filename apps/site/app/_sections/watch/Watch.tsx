import type { Messages } from '../../../i18n/validate';
import { pictureAt } from '../../_film/films';
import { ButtonLink } from '../../_ui/button';
import { PartWords } from '../../_ui/Part';
import styles from './watch.module.css';

type Props = { words: Messages['Home']['watch']; soon: string; action: string };

const front = 0.5;

export function Watch({ words, soon, action }: Props) {
  return (
    <section className={styles.strip}>
      {/* biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture. */}
      <img src={pictureAt('box', 'tall', front)} alt="" loading="lazy" />
      <div>
        <span className={styles.soon}>{soon}</span>
        <PartWords words={words} size="small" />
      </div>
      <ButtonLink href={action} variant="quiet" size="large">
        {words.action}
      </ButtonLink>
    </section>
  );
}
