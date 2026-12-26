import type { ReactNode } from 'react';
import type { Messages } from '../../../i18n/validate';
import { ButtonLink } from '../../_ui/button';
import { PartWords } from '../../_ui/Part';
import { tints } from '../../_ui/tints';
import styles from './job.module.css';

type Words = Messages['Home']['job'];
type State = 'done' | 'waiting' | 'next';

/** One job on one day: the panels are on, and one photo is still open. */
const today: Record<keyof Words['steps'], readonly [State, State, State]> = {
  lead: ['done', 'done', 'done'],
  visit: ['done', 'done', 'done'],
  proposal: ['done', 'done', 'done'],
  installation: ['done', 'done', 'waiting'],
  utility: ['next', 'next', 'next'],
  handover: ['next', 'next', 'next'],
};

export function Job({
  words,
  action,
  children,
}: {
  words: Words;
  action: string;
  children: ReactNode;
}) {
  return (
    <section className={styles.part}>
      <PartWords words={words}>
        <ButtonLink href={action} variant="quiet" size="large">
          {words.action}
        </ButtonLink>
      </PartWords>
      {children}
      <JobSteps words={words} />
    </section>
  );
}

/** The six steps in one line. A phone shows one step and the start of the next. */
export function JobSteps({ words }: { words: Words }) {
  return (
    <ol className={styles.steps} aria-label={words.label}>
      {tints.map((name) => {
        const { name: title, ...tasks } = words.steps[name];
        const states = today[name];
        return (
          <li key={name} data-tint={name} data-now={states.includes('waiting')}>
            <strong>{title}</strong>
            <ul>
              {Object.values(tasks).map((task, index) => {
                const state = states[index] ?? 'next';
                return (
                  <li key={task} data-state={state}>
                    <span className="sr-only">{words[state]}: </span>
                    {task}
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ol>
  );
}
