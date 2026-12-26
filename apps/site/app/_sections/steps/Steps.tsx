import type { Messages } from '../../../i18n/validate';
import { type FilmName, noon, pictureAt, stillUrl, tallFilm } from '../../_film/films';
import { AllIn } from '../../_ui/AllIn';
import { Facts } from '../../_ui/Facts';
import { StepMarks } from './StepMarks';
import styles from './steps.module.css';
import { type StudioStep, studioSteps } from './studio-steps';

type Words = Messages['Studio'];

type Picture = {
  wide: string;
  tall: string;
  /** On the card: a tick for a thing that is found or right, or the colours of the sun. */
  mark?: 'good' | 'sun';
  /** One thing without a place around it, so it gets a ground. */
  cut?: true;
};

function both({ film, place }: { film: FilmName; place: number }) {
  return { wide: pictureAt(film, 'wide', place), tall: pictureAt(film, 'tall', place) };
}

const pictures: Record<StudioStep, Picture> = {
  site: { ...both({ film: 'roof', place: 0 }), mark: 'good' },
  roof: both({ film: 'roof', place: 1 }),
  objects: { wide: stillUrl('objects'), tall: stillUrl('objects-tall') },
  panels: { ...both({ film: 'sun', place: noon }), mark: 'sun' },
  structure: { ...both({ film: 'steel', place: 0 }), cut: true },
  wiring: { ...both({ film: 'wire', place: 1 }), mark: 'good' },
  result: { ...both({ film: 'parts', place: 1 }), mark: 'good', cut: true },
};

export function Steps({ words }: { words: Words }) {
  const steps = studioSteps(words.names);
  return (
    <ol className={styles.steps}>
      {steps.map((step) => {
        const { question, lines, groups } = words.steps[step];
        const { wide, tall, mark, cut } = pictures[step];
        const card = words.card[step];
        return (
          <li key={step} id={step} className={styles.step}>
            <figure className={styles.picture} data-cut={cut}>
              <picture>
                <source media={tallFilm} srcSet={tall} />
                <img src={wide} alt="" loading="lazy" />
              </picture>
              <StepMarks step={step} />
              <ol className={styles.bar} aria-hidden="true">
                {steps.map((name) => (
                  <li key={name} data-open={name === step}>
                    <span>{words.names[name]}</span>
                  </li>
                ))}
              </ol>
              <figcaption className={styles.card}>
                <span className="sr-only">{words.card.example}: </span>
                <strong>{card.title}</strong>
                <span>{card.one}</span>
                <span>{card.two}</span>
                {mark && <i data-mark={mark} aria-hidden="true" />}
              </figcaption>
            </figure>
            <div className={styles.words}>
              <p className={styles.name}>{words.names[step]}</p>
              <h2>{question}</h2>
              <ul>
                {Object.values(lines).map((line) => (
                  <li key={line}>{line}</li>
                ))}
              </ul>
              <AllIn label={words.all.replace('{step}', words.names[step])}>
                <div className={styles.groups}>
                  {Object.values(groups).map(({ name, items }) => (
                    <div key={name}>
                      <h3>{name}</h3>
                      <Facts items={items} small />
                    </div>
                  ))}
                </div>
              </AllIn>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
