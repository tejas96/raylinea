/**
 * The words of the one full-screen state for an app that can reach nothing (`NoConnection`): a
 * boot check with no answer and a device gone offline say the same thing, because neither knows
 * whose side failed. No board draws this screen; the Hindi and Marathi owe a native review.
 */
import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { SIGN_IN } from './sign-in';

export const CONNECTION = {
  title: /*i18n*/ { id: 'Raylinea could not be reached' },
  message: /*i18n*/ { id: 'It may be your connection or ours. Try again in a moment.' },
  stillNoAnswer: /*i18n*/ { id: 'Still no answer from Raylinea.' },
  tooLong: /*i18n*/ { id: 'That is taking too long to answer.' },
  lastTried: /*i18n*/ { id: '{message} Last tried at {time}.' },
} as const;

/** Every word `NoConnection` draws, so its English defaults never reach a reader. */
export function connectionWords(translate: Translator['t']) {
  return {
    title: translate(CONNECTION.title),
    message: translate(CONNECTION.message),
    retryLabel: translate(SIGN_IN.tryAgain),
    failedMessage: translate(CONNECTION.stillNoAnswer),
    timeoutMessage: translate(CONNECTION.tooLong),
    lastTriedSentence: (message: TranslatedText, time: string) =>
      translate(CONNECTION.lastTried, { message, time }),
  };
}

const STUDIO_DOOR = {
  closedTitle: /*i18n*/ { id: 'Open it again from your app' },
  closedLine: /*i18n*/ {
    id: 'This page opens from the app your company uses. Go back there and open it again. Your saved work is safe.',
  },
  endedTitle: /*i18n*/ { id: 'You cannot open this now' },
  endedLine: /*i18n*/ {
    id: 'Your access has ended. Ask the person who runs your company’s app.',
  },
  paused: /*i18n*/ {
    id: 'Your company is paused. You can look and download. You cannot change anything.',
  },
  lookOnly: /*i18n*/ { id: 'You can look here. An editor can change this page.' },
  toProposals: /*i18n*/ { id: 'Back to proposals' },
} as const;

/** What the separate studio says at its door, on an address it does not have, and over a page that this person may not change. */
export function studioDoorWords(translate: Translator['t']) {
  return {
    /** Nobody is signed in: a product opens every page, so the way in is there. */
    closed: { title: translate(STUDIO_DOOR.closedTitle), line: translate(STUDIO_DOOR.closedLine) },
    ended: { title: translate(STUDIO_DOOR.endedTitle), line: translate(STUDIO_DOOR.endedLine) },
    paused: translate(STUDIO_DOOR.paused),
    lookOnly: translate(STUDIO_DOOR.lookOnly),
    toProposals: translate(STUDIO_DOOR.toProposals),
  };
}
