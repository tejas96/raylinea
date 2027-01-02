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
  /** The right that opens it; of several, any one does. */
  readonly right?: Right | readonly Right[];
  /** Only for who has teammates to see. */
  readonly isForTeam?: true;
  /** What the api's `WaitingSources` count for it. Without it the line shows no number. */
  readonly waiting?: 'home' | Page;
  /** The letter after `G` that goes there. */
  readonly letter?: string;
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
  {
    key: 'day',
    entries: [
      {
        key: 'home',
        label: (t) => t('home.title'),
        glyph: 'house',
        href: '/',
        waiting: 'home',
        letter: 'h',
      },
      {
        key: 'tasks',
        label: (t) => t('page.tasks'),
        glyph: 'check',
        href: '/tasks',
        page: 'tasks',
        right: 'task.use',
        waiting: 'tasks',
        letter: 't',
      },
    ],
  },
  { key: 'sell', label: (t) => t('menu.sell'), entries: [] },
  { key: 'build', label: (t) => t('menu.build'), entries: [] },
  { key: 'money', label: (t) => t('menu.money'), entries: [] },
  { key: 'care', label: (t) => t('menu.care'), entries: [] },
];

/** Lines at the foot of the menu: the team, the settings. */
export const menuFoot: readonly MenuEntry[] = [
  {
    key: 'team',
    label: (t) => t('menu.team'),
    glyph: 'people',
    href: '/settings/team',
    isForTeam: true,
    letter: 'p',
  },
  {
    key: 'settings',
    label: (t) => t('settings.title'),
    glyph: 'sliders',
    href: '/settings',
    right: ['company.edit', 'role.manage', 'log.see'],
    letter: 's',
  },
];

/** Pages that the search finds and the menu does not show, as they open from the person's own name. */
export const ownPages: readonly MenuEntry[] = [
  { key: 'me', label: (t) => t('shell.profile'), glyph: 'user', href: '/me' },
  { key: 'me-sign-in', label: (t) => t('me.login'), glyph: 'key', href: '/me/sign-in' },
  { key: 'me-look', label: (t) => t('me.look'), glyph: 'palette', href: '/me/look' },
  { key: 'me-notices', label: (t) => t('me.notices'), glyph: 'bell', href: '/me/notices' },
  { key: 'me-devices', label: (t) => t('me.devices'), glyph: 'monitor', href: '/me/devices' },
];

/** The to-dos open over the page in view, so one is written with no way back to go. */
export const OVER_PAGE = 'over';

/** What can be made from any page: the "New" menu, and the search finds it too. */
export const makeEntries: readonly MenuEntry[] = [
  {
    key: 'make-task',
    label: (t) => t('task.one'),
    glyph: 'check',
    href: OVER_PAGE,
    page: 'tasks',
    right: 'task.use',
    letter: 't',
  },
  {
    key: 'make-invite',
    label: (t) => t('team.invite'),
    glyph: 'user-plus',
    href: '/settings/team/invite',
    right: 'team.manage',
  },
];
