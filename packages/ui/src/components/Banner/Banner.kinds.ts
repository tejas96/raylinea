import type { BannerKind, BannerKindMeta } from './Banner.types';

/** The kind table: tone, ARIA role and glyph per kind. */
export const BANNER_KINDS: Record<BannerKind, BannerKindMeta> = {
  validation: { tone: 'danger', role: 'alert', icon: 'alert' },
  state: { tone: 'warning', role: 'status', icon: 'alert' },
  'review-needed': { tone: 'warning', role: 'status', icon: 'review' },
  info: { tone: 'info', role: 'status', icon: 'info' },
  suggestion: { tone: 'accent', role: 'status', icon: 'spark' },
};

/**
 * THE KINDS THAT REFUSE DISMISSAL. Each one is a fact that does not stop being true because a person
 * tapped the cross: an unfixed validation error, the state the account or the page is in, and a
 * plain statement of what is on screen — "view only".
 */
export const NEVER_DISMISSIBLE: readonly BannerKind[] = ['validation', 'state', 'info'];

export function bannerKind(kind: BannerKind | undefined): BannerKindMeta {
  return kind === undefined ? BANNER_KINDS.state : BANNER_KINDS[kind];
}

export function isNeverDismissible(kind: BannerKind | undefined): boolean {
  return kind !== undefined && NEVER_DISMISSIBLE.includes(kind);
}
