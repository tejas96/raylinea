import type { TranslatedText } from '@raylinea/contracts';
import type { MessageRef, Translator } from '../runtime';

/** What a person who signs writes of themself, and the paper that was signed by hand. */
const FORM = {
  who: /*i18n*/ { id: 'Who signs' },
  me: /*i18n*/ { id: 'Me' },
  outside: /*i18n*/ { id: 'Someone outside' },
  name: /*i18n*/ { id: 'Name' },
  nameNeeded: /*i18n*/ { id: 'Type the name of the person who signs' },
  qualification: /*i18n*/ { id: 'Qualification' },
  licence: /*i18n*/ { id: 'Licence number' },
  day: /*i18n*/ { id: 'Day' },
  addPaper: /*i18n*/ { id: 'Add the signed paper' },
  paperKinds: /*i18n*/ { id: 'A PDF or a photo of it' },
  addingPaper: /*i18n*/ { id: 'Adding the paper' },
  paperAdded: /*i18n*/ { id: 'Added' },
  paperNotAdded: /*i18n*/ { id: 'The paper was not added. Press to try again.' },
  paperTooLarge: /*i18n*/ { id: 'This file is too large. Add one under 2 MB.' },
  paperNotTaken: /*i18n*/ { id: 'Add a PDF or a photo' },
  dropPaper: /*i18n*/ { id: 'Take the paper out' },
} as const;

/** Messages with nothing to fill in, each said by its own key. */
export const plainWords = <Key extends string>(
  t: Translator['t'],
  all: Readonly<Record<Key, MessageRef>>,
) =>
  Object.fromEntries(
    Object.entries<MessageRef>(all).map(([key, message]) => [key, t(message)]),
  ) as Record<Key, TranslatedText>;

export const studioApprovalForm = (t: Translator['t']) => plainWords(t, FORM);
