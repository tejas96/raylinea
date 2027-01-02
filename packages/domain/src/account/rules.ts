const MINUTE_MS = 60_000;
const HOUR_MS = 60 * MINUTE_MS;
const DAY_MS = 24 * HOUR_MS;

export const PASSWORD_MIN = 8;
/** Longer than any phrase a person types, and short enough that hashing one costs the same for all. */
export const PASSWORD_MAX = 200;
export const PERSON_NAME_MAX = 120;
/** What a person writes to whoever runs the product. */
export const SUPPORT_TEXT_MAX = 2_000;

/** A session ends when nobody used it for this long. */
export const SESSION_LIFE_MS = 30 * DAY_MS;
/** How often a used session writes down that it was used. */
export const SESSION_MARK_EVERY_MS = 5 * MINUTE_MS;
export const RESET_LINK_LIFE_MS = HOUR_MS;
export const INVITE_LINK_LIFE_MS = 7 * DAY_MS;
/** How long a person or a company can change their mind about a deletion. */
export const DELETION_WAIT_MS = 30 * DAY_MS;

/** Wrong tries that are counted together: of one account, and from one address. */
export const TRY_WINDOW_MS = 15 * MINUTE_MS;
export const TRIES_BY_ACCOUNT = 8;
export const TRIES_BY_ADDRESS = 40;
/** Somebody who sends their papers takes many pictures: as many from one link, and from one address. */
export const SENDS_BY_LINK = 60;

/** `device` follows what the computer or phone is set to. */
export const LOOKS = ['device', 'light', 'dark'] as const;
export type Look = (typeof LOOKS)[number];

/** The ground of the side menu: as the page, or dark beside a light page. */
export const MENU_LOOKS = ['page', 'dark'] as const;
export type MenuLook = (typeof MENU_LOOKS)[number];

/**
 * How long to wait after wrong tries, in milliseconds: until the oldest of the counted ones leaves the
 * window. 0 when the next try may come now.
 */
export function waitAfterTries(
  tries: { readonly count: number; readonly oldest: number | null },
  limit: number,
  now: number,
): number {
  if (tries.count < limit || tries.oldest === null) return 0;
  return Math.max(0, tries.oldest + TRY_WINDOW_MS - now);
}
