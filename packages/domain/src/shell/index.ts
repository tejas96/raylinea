/**
 * What a screen shows on its own account: the state of a read and how an explainer pages. Pure
 * derivations — the words are `packages/i18n`'s.
 */

export type {
  ExplainerMove,
  ExplainerPagerWords,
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
