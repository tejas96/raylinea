import type { Messages } from '../../i18n/validate';
import { noon, pictureAt } from '../_film/films';
import { Over } from '../_film/Over';
import { SunOnPanels } from '../_film/SunOnPanels';
import { studioSteps } from '../_sections/steps/studio-steps';
import styles from './studio.module.css';

type Props = { words: Messages['Screens']['studio']; names: Messages['Studio']['names'] };

const open = 3;

/** The 3D studio on a tablet: the house fills the screen, and the numbers of the design float over it. */
export function StudioScreen({ words, names }: Props) {
  return (
    <div className={styles.screen} role="img" aria-label={words.label}>
      <div className={styles.house}>
        {/* biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture. */}
        <img src={pictureAt('sun', 'wide', noon)} alt="" />
        <Over>
          <SunOnPanels />
        </Over>
      </div>
      <ol className={styles.steps}>
        {studioSteps(names).map((step, index) => (
          <li key={step} data-state={index < open ? 'done' : index === open ? 'open' : 'next'}>
            {names[step]}
          </li>
        ))}
      </ol>
      <div className={styles.panel}>
        <p className={styles.count}>
          <strong>{words.count}</strong>
          {words.panels}
        </p>
        <p className={styles.size}>
          <span>{words.size}</span>
          {words.year}
        </p>
        <p className={styles.sun}>
          {words.sun}
          <i />
          <span>
            {words.less}
            <span>{words.more}</span>
          </span>
        </p>
        <p className={styles.strings}>{words.strings}</p>
      </div>
      <div className={styles.day}>
        <strong>{words.hour}</strong>
        <svg viewBox="0 0 320 44" aria-hidden="true">
          <path d="M6 38C70-6 250-6 314 38" />
          <circle cx="156" cy="6" r="8" />
        </svg>
      </div>
    </div>
  );
}
