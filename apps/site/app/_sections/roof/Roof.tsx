'use client';

import { type MotionValue, useMotionValueEvent, useTransform } from 'motion/react';
import { useState } from 'react';
import type { Messages } from '../../../i18n/validate';
import { Film } from '../../_film/Film';
import { Pinned } from '../../_film/Pinned';
import { ButtonLink } from '../../_ui/button';
import { useCalm } from '../../_ui/use-media';
import styles from './roof.module.css';
import { Tracing } from './Tracing';

type Words = Messages['Home']['roof'];
type Step = keyof Words['steps'];

const steps = ['address', 'draw', 'rise'] as const satisfies readonly Step[];
/** The view stays flat while the roof is drawn. Then it comes down and the roof gets its height. */
const drawFrom = 0.24;
const drawTo = 0.48;
const riseTo = 0.92;

export function Roof({ words, action }: { words: Words; action: string }) {
  return (
    <Pinned screens={2.5} className={styles.part}>
      {(place) => <Scene words={words} action={action} place={place} />}
    </Pinned>
  );
}

function Scene({
  words,
  action,
  place,
}: Parameters<typeof Roof>[0] & { place: MotionValue<number> }) {
  const position = useTransform(place, [drawTo, riseTo], [0, 1]);
  const drawn = useTransform(place, [drawFrom, drawTo], [0, 1]);
  const calm = useCalm();
  const [step, setStep] = useState<Step>('address');
  // With less motion the picture shows the end, so its lines and its step do too.
  const open = calm ? 'rise' : step;
  useMotionValueEvent(place, 'change', (now) => {
    if (now < drawFrom) setStep('address');
    else setStep(now < drawTo ? 'draw' : 'rise');
  });
  return (
    <>
      <Film film="roof" position={position} still={1} label={words.picture} className={styles.film}>
        {!calm && <Tracing drawn={drawn} position={position} pin={open === 'address'} />}
      </Film>
      <div className={styles.words}>
        <h2>{words.title}</h2>
        <ol>
          {steps.map((name) => (
            <li key={name} aria-current={name === open ? 'step' : undefined}>
              <strong>{words.steps[name].name}</strong>
              <p>{words.steps[name].line}</p>
            </li>
          ))}
        </ol>
        <ButtonLink href={action} variant="quiet" size="large">
          {words.action}
        </ButtonLink>
      </div>
    </>
  );
}
