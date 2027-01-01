/**
 * What a screen shows on its own account: the state of a read, how an explainer pages, a passing
 * message, the greeting's part of the day. Pure derivations — the words are `packages/i18n`'s.
 */

export type { DayPart } from './day-part';
export { DAY_PARTS, dayPart } from './day-part';
export type {
  ExplainerMove,
  ExplainerPagerWords,
  ExplainerPages,
  ExplainerPaging,
  ExplainerView,
} from './explainer';
export {
  capExplainerPages,
  EXPLAINER_MAX_PAGES,
  explainerPageAfter,
  explainerView,
} from './explainer';

export type { Read, ReadFailure } from './read';
export { mapRead } from './read';
