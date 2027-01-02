'use client';
import type { Found, TranslatedText } from '@raylinea/contracts';
import { useSearch } from '@raylinea/data/react';
import type { Read } from '@raylinea/domain';
import type { Translate } from '@raylinea/i18n';
import { useT } from '@raylinea/i18n/react';
import type { SearchFound, SearchHitGroup, ShellGlyphName } from '@raylinea/ui';
import { recordPlaces, useMoment } from '../../shared';

/** One thing the search can do by itself: open a page, make something, sign out. */
export interface SearchAct {
  readonly key: string;
  readonly label: TranslatedText;
  /** What else people call it, with a `|` between the words. */
  readonly finds?: string;
  readonly glyph: ShellGlyphName;
  readonly act: () => void;
  /** It only opens a page, which the search lists among the pages already. */
  readonly isPage?: boolean;
}

export interface SearchLocal {
  readonly pages: readonly SearchAct[];
  readonly acts: readonly SearchAct[];
}

/** The same letters with and without their marks: "uber" finds "Übersicht". */
const bare = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

/** By its name, or by other words for it: each typed word begins one of them, so "bank acc" finds the account. */
const fitting = (typed: string, all: readonly SearchAct[]) => {
  const asked = bare(typed);
  const parts = asked.split(/\s+/u);
  return all.filter(({ label, finds = '' }) => {
    if (bare(label).includes(asked)) return true;
    const words = bare(`${label} ${finds}`).split(/[\s,]+/u);
    return parts.every((part) => words.some((word) => word.startsWith(part)));
  });
};

const groupOf = (key: string, label: TranslatedText, items: SearchHitGroup['items']) =>
  items.length === 0 ? [] : [{ key, label, items }];

/** The records by kind, as the places are written. A kind with no page is left out. */
function recordGroups(
  t: Translate,
  found: readonly Found[],
  dayOf: (day: string) => string,
): readonly SearchHitGroup[] {
  return Object.entries(recordPlaces).flatMap(([kind, { glyph, group }]) =>
    groupOf(
      kind,
      group(t),
      found
        .filter((each) => each.kind === kind)
        .map(({ id, label, detail, day }) => ({
          key: `${kind}:${id}`,
          label,
          about: day === null ? (detail ?? undefined) : dayOf(day),
          glyph,
        })),
    ),
  );
}

/**
 * What the search shows for what is typed: records of the server, then pages and acts of the app. Pages
 * are there at once, and stay while the server is asked or does not answer.
 */
export function useFound(typed: string, { pages, acts }: SearchLocal): Read<SearchFound> {
  const t = useT();
  const { dayOf } = useMoment();
  const hasPlaces = Object.keys(recordPlaces).length > 0;
  const records = useSearch(hasPlaces ? typed : '');
  const isAsked = hasPlaces && typed.trim() !== '';
  const groups = [
    ...(isAsked && records.kind === 'ready' ? recordGroups(t, records.value, dayOf) : []),
    ...groupOf('pages', t('shell.pages'), fitting(typed, pages)),
    ...groupOf('acts', t('shell.acts'), fitting(typed, acts)),
  ];
  const isOut = isAsked && (records.kind === 'loading' || records.kind === 'failed');
  if (groups.length === 0 && isOut) return records as Read<never>;
  return { kind: 'ready', value: { query: typed, groups } };
}
