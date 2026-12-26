import type { Messages } from '../../i18n/validate';
import { StatusBar } from '../_devices/Device';
import styles from './plant.module.css';

/** The share of each string on this plant. One of them is weak. */
const strings = [
  { name: '11', height: '92%' },
  { name: '12', height: '95%' },
  { name: '13', height: '90%' },
  { name: '14', height: '46%', weak: true },
  { name: '15', height: '93%' },
  { name: '16', height: '96%' },
  { name: '17', height: '91%' },
];

/** One plant on a phone: is it well, how much it gives now, and what needs a visit. */
export function PlantScreen({ words }: { words: Messages['Screens']['plant'] }) {
  return (
    <div className={styles.screen} role="img" aria-label={words.label}>
      <StatusBar />
      <p className={styles.title}>{words.title}</p>
      <p className={styles.state}>{words.state}</p>
      <div className={styles.power}>
        <p>
          {words.now}
          <strong>{words.power}</strong>
        </p>
        <p>
          {words.day}
          <strong>{words.energy}</strong>
        </p>
        <svg viewBox="0 0 340 130" aria-hidden="true">
          <defs>
            <linearGradient id="power" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="#ff7a14" stopOpacity=".55" />
              <stop offset="1" stopColor="#ffc861" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0 128C40 126 62 104 90 66S150 10 182 12s34 14 50 18 20-4 30 2V130H0Z"
            fill="url(#power)"
          />
          <path
            className={styles.line}
            d="M0 128C40 126 62 104 90 66S150 10 182 12s34 14 50 18 20-4 30 2"
          />
          <path className={styles.rest} d="M262 32C288 46 312 118 340 128" />
          <circle cx="262" cy="32" r="7" />
        </svg>
      </div>
      <div className={styles.strings}>
        <p>
          <strong>{words.weak}</strong>
          {words.weakLine}
        </p>
        <ol>
          {strings.map(({ name, height, weak }) => (
            <li key={name} data-weak={weak}>
              <i style={{ height }} />
              {name}
            </li>
          ))}
        </ol>
      </div>
      <p className={styles.visit}>{words.visit}</p>
    </div>
  );
}
