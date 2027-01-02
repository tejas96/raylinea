import type { Notice, TranslatedText } from '@raylinea/contracts';
import { noticePageOf } from '@raylinea/data/react';
import type { SubjectKind } from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import type { ShellGlyphName } from '@raylinea/ui';

const IS_ID = /^[0-9a-f-]{36}$/u;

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
  task: { glyph: 'list-todo', group: (t) => t('page.tasks'), href: (id) => `/tasks/${id}` },
  lead: { glyph: 'flag', group: (t) => t('page.leads'), href: (id) => `/leads/${id}` },
  customer: {
    glyph: 'user',
    group: (t) => t('search.customers'),
    href: (id) => `/customers/${id}`,
  },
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

/** The record whose own page this is, or `null`: what is written there belongs to it. */
export function recordAt(pathname: string): { kind: SubjectKind; id: string } | null {
  const id = pathname.split('/').at(-1) ?? '';
  const kinds = Object.keys(recordPlaces) as SubjectKind[];
  const kind = kinds.find((each) => recordPlaces[each]?.href(id) === pathname);
  return kind === undefined || !IS_ID.test(id) ? null : { kind, id };
}

/** The address of a record, or `null` while its kind has no page. */
export function addressOf(kind: string, id: string): string | null {
  const place = Object.entries(recordPlaces).find(([each]) => each === kind)?.[1];
  return place === undefined ? null : place.href(id);
}

/** Where a notice leads: to the page that its kind names, or else to the record it is about. */
export function placeOfNotice({ kind, subject }: Pick<Notice, 'kind' | 'subject'>): string | null {
  const page = noticePageOf(kind);
  return page === null ? addressOf(subject.kind, subject.id) : `/${page}`;
}
