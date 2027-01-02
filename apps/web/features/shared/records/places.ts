import type { TranslatedText } from '@raylinea/contracts';
import type { SubjectKind } from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import type { ShellGlyphName } from '@raylinea/ui';

/** Where a record of one kind opens, and what the search calls a list of them. */
export interface RecordPlace {
  readonly glyph: ShellGlyphName;
  readonly group: (t: Translate) => TranslatedText;
  readonly href: (id: string) => string;
}

/**
 * **The records that have a page.** The search shows a kind, and a notice opens it, from the day its
 * line is here. The api's own side is a `SearchSources` entry.
 */
export const recordPlaces: Readonly<Partial<Record<SubjectKind, RecordPlace>>> = {
  task: { glyph: 'check', group: (t) => t('page.tasks'), href: (id) => `/tasks/${id}` },
  member: { glyph: 'user', group: (t) => t('menu.team'), href: (id) => `/settings/team/${id}` },
  invitation: { glyph: 'send', group: (t) => t('menu.team'), href: () => '/settings/team' },
  role: {
    glyph: 'shield',
    group: (t) => t('settings.roles'),
    href: (id) => `/settings/roles/${id}`,
  },
  company: {
    glyph: 'building',
    group: (t) => t('settings.company'),
    href: () => '/settings/company',
  },
};

/** The address of a record, or `null` while its kind has no page. */
export function addressOf(kind: string, id: string): string | null {
  const place = Object.entries(recordPlaces).find(([each]) => each === kind)?.[1];
  return place === undefined ? null : place.href(id);
}
