'use client';

import { Accordion } from '@base-ui/react/accordion';
import { PartWords } from '../../_ui/Part';
import styles from './questions.module.css';

type Words = { title: string; list: Record<string, { question: string; answer: string }> };

export function Questions({ words }: { words: Words }) {
  return (
    <section className={styles.part}>
      <PartWords words={words} size="small" />
      <Accordion.Root hiddenUntilFound className={styles.list}>
        {Object.entries(words.list).map(([name, { question, answer }]) => (
          <Accordion.Item key={name} value={name}>
            <Accordion.Header>
              <Accordion.Trigger>
                {question}
                <svg viewBox="0 0 20 20" aria-hidden="true">
                  <path d="M10 3v14M3 10h14" />
                </svg>
              </Accordion.Trigger>
            </Accordion.Header>
            <Accordion.Panel className={styles.answer}>
              <p>{answer}</p>
            </Accordion.Panel>
          </Accordion.Item>
        ))}
      </Accordion.Root>
    </section>
  );
}
