import type { Messages } from '../../i18n/validate';
import { StatusBar } from '../_devices/Device';
import { Icon, type IconName } from '../_ui/icons';
import styles from './day.module.css';

type Words = Messages['Screens']['day'];

const icons = {
  call: 'M6.6 3.5 9 8 7.2 9.8a12 12 0 0 0 7 7L16 15l4.5 2.4c-.3 2-1.7 3.3-3.6 3.1C9.600 19.800 4.200 14.400 3.500 7.100 3.300 5.200 4.600 3.800 6.600 3.500Z',
  map: 'M12 21c4.500-5 6.800-8.500 6.800-11.500a6.800 6.800 0 0 0-13.600 0C5.200 12.500 7.500 16 12 21Zm0-9.200a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600Z',
};

const states = ['late', 'today', 'done'] as const;
const tabs: readonly IconName[] = ['list', 'users', 'folder', 'plus'];

/** One person's day on a phone. What is late comes first, and each step of a job has its colour. */
export function DayScreen({
  words,
  steps,
}: {
  words: Words;
  steps: Messages['Home']['job']['steps'];
}) {
  const tasks = [
    { state: 'late', step: 'lead', time: words.late, name: words.one, line: words.oneLine },
    { state: 'today', step: 'visit', time: '11:30', name: words.two, line: words.twoLine },
    {
      state: 'today',
      step: 'installation',
      time: '16:00',
      name: words.three,
      line: words.threeLine,
    },
    { state: 'done', step: 'handover', time: words.done, name: words.four, line: words.fourLine },
    { state: 'done', step: 'proposal', time: words.done, name: words.five, line: words.fiveLine },
  ] as const;
  const names = { late: words.late, today: words.today, done: words.done };
  return (
    <div className={styles.screen} role="img" aria-label={words.label}>
      <StatusBar />
      <header>
        <p>{words.date}</p>
        <p className={styles.title}>{words.title}</p>
      </header>
      <ul className={styles.counts}>
        {states.map((state) => (
          <li key={state} data-state={state}>
            <strong>{tasks.filter((task) => task.state === state).length}</strong>
            {names[state]}
          </li>
        ))}
      </ul>
      <ul className={styles.tasks}>
        {tasks.map(({ state, step, time, name, line }) => (
          <li key={name} data-state={state} data-tint={step}>
            <p className={styles.top}>
              <span>{steps[step].name}</span>
              <time>{time}</time>
            </p>
            <strong>{name}</strong>
            <p>{line}</p>
            {state !== 'done' && (
              <p className={styles.acts}>
                {(['call', 'map'] as const).map((act) => (
                  <span key={act} data-act={act}>
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path d={icons[act]} />
                    </svg>
                    {words[act]}
                  </span>
                ))}
              </p>
            )}
          </li>
        ))}
      </ul>
      <ul className={styles.tabs}>
        {words.tabs.split('\n').map((tab, index) => (
          <li key={tab} data-open={index === 0}>
            <Icon name={tabs[index] ?? 'list'} />
            {tab}
          </li>
        ))}
      </ul>
    </div>
  );
}
