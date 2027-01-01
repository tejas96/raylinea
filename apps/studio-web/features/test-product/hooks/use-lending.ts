'use client';
import { FRAME_BRIDGE_VERSION, type FrameLend, frameTokenNeededSchema } from '@raylinea/contracts';
import { type RefObject, useEffect } from 'react';
import { lendToken } from '../actions';
import type { TestPerson } from '../cards';

/** What the page answers when the studio asks for a token: one, or why there is none. */
export const LEND_ANSWERS = ['token', 'signed-out', 'no-right', 'not-now', 'silence'] as const;
export type LendAnswer = (typeof LEND_ANSWERS)[number];

async function answerOf(answer: LendAnswer, person: TestPerson): Promise<FrameLend | null> {
  if (answer === 'silence') return null;
  if (answer === 'token') {
    try {
      return { v: FRAME_BRIDGE_VERSION, kind: 'token', token: await lendToken(person) };
    } catch (error) {
      // A product whose own server does not answer says so at once, and is asked again.
      console.error('The studio lent no token.', error);
      return { v: FRAME_BRIDGE_VERSION, kind: 'no-token', why: 'not-now' };
    }
  }
  return { v: FRAME_BRIDGE_VERSION, kind: 'no-token', why: answer };
}

/** The product's half of the frame messages: it hears its own frame alone, and answers that address alone. */
export function useLending(
  frame: RefObject<HTMLIFrameElement | null>,
  studio: string,
  person: TestPerson,
  answer: LendAnswer,
): void {
  useEffect(() => {
    const hear = async ({ source, origin, data }: MessageEvent) => {
      const page = frame.current?.contentWindow ?? null;
      if (page === null || source !== page || origin !== studio) return;
      if (!frameTokenNeededSchema.safeParse(data).success) return;
      const lent = await answerOf(answer, person);
      if (lent !== null) page.postMessage(lent, studio);
    };
    window.addEventListener('message', hear);
    return () => window.removeEventListener('message', hear);
  }, [frame, studio, person, answer]);
}
