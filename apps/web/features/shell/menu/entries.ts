import type { TranslatedText } from '@raylinea/contracts';
import type { Page, Right } from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import type { ShellGlyphName } from '@raylinea/ui';

/** What a page of the app is called and where it is. The side menu and the search both read it. */
export interface MenuEntry {
  readonly key: string;
  readonly label: (t: Translate) => TranslatedText;
  readonly glyph: ShellGlyphName;
  readonly href: string;
  /** The page's own name in the roles: a role that hides it has no line for it. */
  readonly page?: Page;
  /** The right that opens it. */
  readonly right?: Right;
}

export interface MenuGroup {
  readonly key: string;
  /** The first group has no name: what everybody opens first. */
  readonly label?: (t: Translate) => TranslatedText;
  readonly entries: readonly MenuEntry[];
}

/**
 * **The side menu, by the job it helps with.** A page adds its line here on the day it exists, never
 * before. A group with no line to show is not drawn.
 */
export const menuGroups: readonly MenuGroup[] = [
  { key: 'day', entries: [] },
  { key: 'sell', label: (t) => t('menu.sell'), entries: [] },
  { key: 'build', label: (t) => t('menu.build'), entries: [] },
  { key: 'money', label: (t) => t('menu.money'), entries: [] },
  { key: 'care', label: (t) => t('menu.care'), entries: [] },
];

/** Lines at the foot of the menu: the team, the settings. */
export const menuFoot: readonly MenuEntry[] = [];

/** Pages that the search finds and the menu does not show, as they open from the person's own name. */
export const ownPages: readonly MenuEntry[] = [
  { key: 'me', label: (t) => t('shell.profile'), glyph: 'user', href: '/me' },
  { key: 'me-sign-in', label: (t) => t('me.login'), glyph: 'key', href: '/me/sign-in' },
  { key: 'me-look', label: (t) => t('me.look'), glyph: 'palette', href: '/me/look' },
  { key: 'me-notices', label: (t) => t('me.notices'), glyph: 'bell', href: '/me/notices' },
  { key: 'me-devices', label: (t) => t('me.devices'), glyph: 'monitor', href: '/me/devices' },
];

/** What can be made from any page: the "New" menu, and the search finds it too. */
export const makeEntries: readonly MenuEntry[] = [];
