import type { TranslatedText } from '@raylinea/contracts';
import type { Page, Right } from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import type { ShellGlyphName } from '@raylinea/ui';
import { type OverPage, settingsPlaces } from '../../shared';

/** What a page of the app is called and where it is. The side menu and the search both read it. */
export interface MenuEntry {
  readonly key: string;
  readonly label: (t: Translate) => TranslatedText;
  /** What else people call it, with a comma between them. The search finds it by them too. */
  readonly finds?: (t: Translate) => string;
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
        finds: (t) => t('find.home'),
        glyph: 'house',
        href: '/',
        waiting: 'home',
        letter: 'h',
      },
      {
        key: 'tasks',
        label: (t) => t('page.tasks'),
        finds: (t) => t('find.tasks'),
        glyph: 'list-todo',
        href: '/tasks',
        page: 'tasks',
        right: 'task.use',
        waiting: 'tasks',
        letter: 't',
      },
    ],
  },
  {
    key: 'sell',
    label: (t) => t('menu.sell'),
    entries: [
      {
        key: 'leads',
        label: (t) => t('page.leads'),
        finds: (t) => t('find.leads'),
        glyph: 'flag',
        href: '/leads',
        page: 'leads',
        waiting: 'leads',
        letter: 'l',
      },
    ],
  },
  { key: 'build', label: (t) => t('menu.build'), entries: [] },
  { key: 'money', label: (t) => t('menu.money'), entries: [] },
  { key: 'care', label: (t) => t('menu.care'), entries: [] },
];

/** Lines at the foot of the menu: the team, the log, the settings. */
export const menuFoot: readonly MenuEntry[] = [
  {
    key: 'team',
    label: (t) => t('menu.team'),
    finds: (t) => t('find.team'),
    glyph: 'people',
    href: '/settings/team',
    isForTeam: true,
    letter: 'p',
  },
  {
    key: 'log',
    label: (t) => t('settings.log'),
    finds: (t) => t('find.log'),
    glyph: 'clock',
    href: '/settings/log',
    right: 'log.see',
  },
  {
    key: 'settings',
    label: (t) => t('settings.title'),
    finds: (t) => t('find.settings'),
    glyph: 'sliders',
    href: '/settings',
    right: ['company.edit', 'role.manage', 'log.see'],
    letter: 's',
  },
];

/** The pages of the settings that the menu has no line for: the search opens each of them at once. */
export const settingsPages: readonly MenuEntry[] = settingsPlaces
  .filter(({ key }) => !menuFoot.some(({ href }) => href === `/settings/${key}`))
  .map(({ key, ...place }) => ({
    key: `settings-${key}`,
    href: `/settings/${key}`,
    ...{ label: place.label, finds: place.finds, glyph: place.glyph },
    right: 'rights' in place ? place.rights : undefined,
  }));

/** Pages that the search finds and the menu does not show, as they open from the person's own name. */
export const ownPages: readonly MenuEntry[] = [
  {
    key: 'me',
    label: (t) => t('shell.profile'),
    finds: (t) => t('find.me'),
    glyph: 'user',
    href: '/me',
  },
  {
    key: 'me-sign-in',
    label: (t) => t('me.login'),
    finds: (t) => t('find.meLogin'),
    glyph: 'key',
    href: '/me/sign-in',
  },
  {
    key: 'me-look',
    label: (t) => t('me.look'),
    finds: (t) => t('find.meLook'),
    glyph: 'palette',
    href: '/me/look',
  },
  {
    key: 'me-notices',
    label: (t) => t('me.notices'),
    finds: (t) => t('find.meNotices'),
    glyph: 'bell',
    href: '/me/notices',
  },
  {
    key: 'me-devices',
    label: (t) => t('me.devices'),
    finds: (t) => t('find.meDevices'),
    glyph: 'monitor',
    href: '/me/devices',
  },
  {
    key: 'help',
    label: (t) => t('help.title'),
    finds: (t) => t('find.help'),
    glyph: 'info',
    href: '/help',
  },
];

/** The address of what opens over the page in view: nobody has a way back to go. */
export const overAt = (name: OverPage) => `over:${name}`;

/** What can be made from any page: the "New" menu, and the search finds it too. */
export const makeEntries: readonly MenuEntry[] = [
  {
    key: 'make-lead',
    label: (t) => t('search.lead'),
    finds: (t) => t('find.makeLead'),
    glyph: 'flag',
    href: overAt('lead'),
    page: 'leads',
    letter: 'l',
  },
  {
    key: 'make-task',
    label: (t) => t('task.one'),
    finds: (t) => t('find.makeTask'),
    glyph: 'list-todo',
    href: overAt('tasks'),
    page: 'tasks',
    right: 'task.use',
    letter: 't',
  },
  {
    key: 'make-invite',
    label: (t) => t('team.invite'),
    finds: (t) => t('find.makeInvite'),
    glyph: 'user-plus',
    href: overAt('invite'),
    right: 'team.manage',
  },
];
