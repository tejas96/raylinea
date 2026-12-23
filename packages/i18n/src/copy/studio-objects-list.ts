import type { TranslatedText } from '@raylinea/contracts';
import type { ObjectKind } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/**
 * The Objects list by kind: a kind's row, a thing by its kind's number and where it
 * stands, the search past 12 things, and a full design's count.
 */
const LIST = {
  group: /*i18n*/ { id: '{kind}, {count, plural, one {# object} other {# objects}}' },
  numbered: /*i18n*/ { id: '{kind} {number}' },
  spoken: /*i18n*/ { id: '{name}, {where}' },
  standsTall: /*i18n*/ { id: '{where} · {height} tall' },
  find: /*i18n*/ { id: 'Find an object' },
  findClear: /*i18n*/ { id: 'Clear the search' },
  noMatch: /*i18n*/ { id: 'Nothing matches. Try another word.' },
  full: /*i18n*/ { id: '{count} of {most} objects · this design is full' },
} as const;

/** The list's words, part of the studio canvas's; `kindName` and `ground` are the Objects step's own. */
export function studioObjectsListWords(
  t: T,
  kindName: (kind: ObjectKind) => TranslatedText,
  /** The Objects step's own word for the ground (its + list's tab). */
  ground: TranslatedText,
) {
  return {
    objectsGroup: (kind: ObjectKind, count: number) =>
      t(LIST.group, { kind: kindName(kind), count }),
    /** A thing in the list: its kind and its number in the order they were added. */
    objectNumbered: (kind: ObjectKind, number: number) =>
      t(LIST.numbered, { kind: kindName(kind), number }),
    /** A thing's row as a screen reader says it: its name, then where it stands and how tall. */
    objectListedSpoken: (name: string, where: string) => t(LIST.spoken, { name, where }),
    objectsOnGround: ground,
    /** A thing's second line: where it stands, and how tall it is. */
    objectStandsTall: (where: string, height: string) => t(LIST.standsTall, { where, height }),
    objectsFind: t(LIST.find),
    objectsFindClear: t(LIST.findClear),
    objectsNoMatch: t(LIST.noMatch),
    /** A full design: how many it holds of the most it can, said where the list and its button are. */
    objectsFullCount: (count: number, most: number) => t(LIST.full, { count, most }),
  };
}
