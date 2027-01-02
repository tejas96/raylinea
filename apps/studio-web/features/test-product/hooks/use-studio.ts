'use client';
import { TOKEN_REFUSALS } from '@raylinea/domain';
import { openStudio, type StudioFrame, type StudioTheme } from '@raylinea/studio-connect';
import { type RefObject, useEffect, useInsertionEffect, useRef, useState } from 'react';
import { lendToken } from '../actions';
import type { TestPerson } from '../cards';

/** What the page answers when the studio asks for a token: one, or why there is none. */
export const LEND_ANSWERS = ['token', ...TOKEN_REFUSALS, 'silence'] as const;
export type LendAnswer = (typeof LEND_ANSWERS)[number];

export interface StudioChoices {
  readonly studio: string;
  /** The page to open; `visit` makes the same address a new studio. `null`: none is open. */
  readonly shown: { readonly path: string; readonly visit: number } | null;
  readonly person: TestPerson;
  readonly answer: LendAnswer;
  readonly theme: StudioTheme;
  /** The product shows a page of its own when the person leaves. */
  readonly takesExits: boolean;
  readonly onLeft: () => void;
}

/** Lines the page keeps, newest first. */
const LINES_KEPT = 6;

async function answerOf(answer: LendAnswer, person: TestPerson): Promise<string> {
  if (answer === 'silence') return new Promise(() => undefined);
  return answer === 'token' ? lendToken(person) : answer;
}

/** The product's half of the connection, through the plug alone. */
export function useStudio(place: RefObject<HTMLElement | null>, choices: StudioChoices) {
  const [said, setSaid] = useState<readonly string[]>([]);
  const opened = useRef<StudioFrame | null>(null);
  const now = useRef(choices);
  useInsertionEffect(() => {
    now.current = choices;
  });
  const { studio, shown, theme } = choices;
  const say = (line: string) => setSaid((lines) => [line, ...lines].slice(0, LINES_KEPT));

  // biome-ignore lint/correctness/useExhaustiveDependencies: one studio for each visit — a new choice reaches the open one below, or waits for the next
  useEffect(() => {
    if (place.current === null || shown === null) return;
    const { takesExits } = now.current;
    const frame = openStudio(place.current, {
      address: studio,
      page: shown.path,
      lend: () => answerOf(now.current.answer, now.current.person),
      theme: now.current.theme,
      onPage: (page) => say(`page ${page}`),
      ...(takesExits && {
        onExit: (exit) => {
          say(exit.to === 'deal' ? `exit to the deal ${exit.dealId}` : 'exit to home');
          now.current.onLeft();
        },
      }),
    });
    opened.current = frame;
    return () => {
      opened.current = null;
      frame.close();
    };
  }, [studio, shown]);
  useEffect(() => opened.current?.setTheme(theme), [theme]);

  return {
    said,
    /** As a product that wants to show another page of its own. */
    close: async () => {
      const answer = await opened.current?.canLeave();
      if (answer === undefined) return;
      say(`canLeave: ${answer}`);
      if (answer !== 'stay') now.current.onLeft();
    },
  };
}
