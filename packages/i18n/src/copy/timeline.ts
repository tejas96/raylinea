/** `Timeline`'s own words (`packages/ui`'s `TimelineWords`). What happened is said by its module. */
import type { Translator } from '../runtime';
import { listWords } from './data-table';

const TIMELINE = {
  today: /*i18n*/ { id: 'Today' },
  yesterday: /*i18n*/ { id: 'Yesterday' },
  earlier: /*i18n*/ { id: 'Show earlier' },
  earlierFailed: /*i18n*/ { id: 'The earlier ones did not come.' },
  acts: /*i18n*/ { id: 'What to do with this: {title}' },
} as const;

export function timelineWords(t: Translator['t']) {
  return {
    ...listWords(t),
    today: t(TIMELINE.today),
    yesterday: t(TIMELINE.yesterday),
    earlier: t(TIMELINE.earlier),
    earlierFailed: t(TIMELINE.earlierFailed),
    acts: (title: string) => t(TIMELINE.acts, { title }),
  };
}
