'use client';
import type { DrawingReader } from '@raylinea/domain';
import { useState } from 'react';
import type { PaperSetChoice, PaperSetScreen } from './paper-set-view';
import { useStableMoves } from './stable-moves';

const USUAL: PaperSetChoice = {
  ...{ changed: new Map(), withRates: false },
  connection: { consumer: null, application: null },
};

/** What a person picks of a set: for another reader they pick anew, and the power company's numbers stay typed. */
export function usePaperChoice(reader: DrawingReader | null) {
  const [choice, setChoice] = useState(USUAL);
  const [of, setOf] = useState(reader);
  if (of !== reader) {
    setOf(reader);
    setChoice(({ connection }) => ({ ...USUAL, connection }));
  }
  return {
    choice,
    moves: useStableMoves<Pick<PaperSetScreen['moves'], 'tick' | 'rates' | 'number'>>({
      tick: (key, on) =>
        setChoice((was) => ({ ...was, changed: new Map([...was.changed, [key, on]]) })),
      rates: (withRates) => setChoice((was) => ({ ...was, withRates })),
      number: (which, typed) =>
        setChoice((was) => ({ ...was, connection: { ...was.connection, [which]: typed } })),
    }),
  };
}
