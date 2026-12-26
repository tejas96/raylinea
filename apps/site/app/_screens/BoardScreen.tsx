import type { Messages } from '../../i18n/validate';
import { noon, pictureAt, pictureUrl, stillUrl } from '../_film/films';
import { pairs } from '../_ui/pairs';
import { type Tint, tints } from '../_ui/tints';
import styles from './board.module.css';

type Props = { words: Messages['Screens']['board']; steps: Messages['Home']['job']['steps'] };

/** The number of the picture in its film. */
const evening = 12;

type Job = { step: Tint; picture?: string };
/** Where each example job is today. The other screens show the same jobs in the same step. */
const today: readonly Job[] = [
  { step: 'installation', picture: pictureAt('sun', 'tall', noon) },
  { step: 'visit', picture: pictureUrl('build', 'tall', 0) },
  { step: 'installation', picture: stillUrl('layout-sun-tall') },
  { step: 'lead' },
  { step: 'handover' },
  { step: 'proposal' },
  { step: 'lead' },
  { step: 'proposal', picture: pictureUrl('rise', 'tall', 0) },
  { step: 'utility' },
  { step: 'visit' },
  { step: 'utility', picture: stillUrl('layout-more-tall') },
  { step: 'handover', picture: pictureUrl('rise', 'tall', evening) },
  { step: 'lead' },
  { step: 'handover' },
];
const people = ['AK', 'SM', 'JL', 'RN'];

/** All jobs of a company on a tablet: one column for each step, each in its own colour. */
export function BoardScreen({ words, steps }: Props) {
  const jobs = pairs(words.jobs, '|').map((job, index) => ({
    ...job,
    ...today[index],
    person: index % people.length,
  }));
  const tasks = words.tasks.split('|');
  return (
    <div className={styles.screen} role="img" aria-label={words.label}>
      <header>
        <p className={styles.title}>{words.title}</p>
        <p className={styles.filter}>
          <span data-open>{words.all}</span>
          <span>{words.mine}</span>
        </p>
      </header>
      <ol>
        {tints.map((step, column) => {
          const here = jobs.filter((job) => job.step === step);
          return (
            <li key={step} data-tint={step}>
              <h4>
                {steps[step].name}
                <span>{here.length}</span>
              </h4>
              {here.map(({ name, words: size, picture, person }) => (
                <article key={name}>
                  {picture && (
                    // biome-ignore lint/performance/noImgElement: the site is plain files, so nothing resizes a picture.
                    <img src={picture} alt="" loading="lazy" />
                  )}
                  <strong>{name}</strong>
                  <p>{size}</p>
                  <p className={styles.task}>
                    <span>{tasks[column]}</span>
                    <b data-person={person}>{people[person]}</b>
                  </p>
                </article>
              ))}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
