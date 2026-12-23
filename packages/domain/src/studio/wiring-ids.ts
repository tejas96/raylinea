/**
 * The ids a design gives its wiring (`T-M05-006`): short, so 20,000 strings stay small. Each is a brand: a
 * reader takes one through its check, and a writer through its maker. A string's and a box's id is never
 * given twice: they count on (`lastString`, `lastBox` keep the last number given), so the id of one that is
 * gone never comes back to name another. A model keeps no counter: a new one takes the lowest number free,
 * since what named a gone one goes in the same change (`wiringTidied`).
 *
 * An id is never what a person reads: they read the place in the list, 1 to n.
 */

declare const WIRED_STRING: unique symbol;
/** A string of the design, or an AC line of small inverters: `s1`, `s2`. */
export type StringId = string & { readonly [WIRED_STRING]: true };
declare const WIRED_BOX: unique symbol;
/** An inverter of the design: `b1`, `b2`. */
export type BoxId = string & { readonly [WIRED_BOX]: true };
declare const WIRED_MODEL: unique symbol;
/** An inverter model the design names, `m1` to `m8`. */
export type ModelId = string & { readonly [WIRED_MODEL]: true };

/** What gives power to the grid's side: an inverter, a line of small ones, or the battery there. */
export type SourceId = BoxId | StringId | 'ac';

/** The most ids of one kind a design ever gives out. */
export const WIRING_IDS_MAX = 9_999_999;
const STRING_ID = /^s[1-9]\d{0,6}$/;
const BOX_ID = /^b[1-9]\d{0,6}$/;
const MODEL_ID = /^m[1-9]\d{0,6}$/;

export const isStringId = (text: string): text is StringId => STRING_ID.test(text);
export const isBoxId = (text: string): text is BoxId => BOX_ID.test(text);
export const isModelId = (text: string): text is ModelId => MODEL_ID.test(text);

const idOf =
  <Id extends string>(letter: string, is: (text: string) => text is Id) =>
  (n: number): Id | null => {
    const id = `${letter}${n}`;
    return Number.isInteger(n) && is(id) ? id : null;
  };

/** The `n`th string id, from 1; `null` past the last. */
export const stringIdOf = idOf('s', isStringId);
/** The `n`th box id, from 1; `null` past the last. */
export const boxIdOf = idOf('b', isBoxId);
/** The `n`th model id, from 1; `null` past the last. */
export const modelIdOf = idOf('m', isModelId);

/** The number an id was given at: `s12` is 12. */
export const wiringIdNumber = (id: StringId | BoxId | ModelId): number => Number(id.slice(1));

/**
 * A cable of the wiring, by what it serves, so it keeps its name while the rest of the design changes:
 *
 * - `string:s4` — a string's plus and minus together, or an AC line of small inverters.
 * - `way:b1:<roof>` — the shared way the strings of a box take off a roof.
 * - `box:b1` — from a box to its AC board.
 * - `board:b7` — from the AC board whose first box is `b7` to the main board.
 * - `lines:0` — from an AC board that only small inverters feed, from 0, to the main board.
 * - `combiner:b1:0` — from a central box's combiner, from 0, to the box.
 * - `battery:b1`, `battery:ac` — a battery to its hybrid, or to the AC side.
 * - `meter` — the last way, to where solar joins.
 */
export type CableName =
  | `string:${StringId}`
  | `way:${BoxId}:${string}`
  | `box:${BoxId}`
  | `board:${BoxId}`
  | `lines:${number}`
  | `combiner:${BoxId}:${number}`
  | `battery:${BoxId | 'ac'}`
  | 'meter';

/** What a cable's name says. */
export type CableNamed =
  | { readonly of: 'string'; readonly string: StringId }
  | { readonly of: 'way'; readonly box: BoxId; readonly roof: string }
  | { readonly of: 'box' | 'board'; readonly box: BoxId }
  | { readonly of: 'lines'; readonly nth: number }
  | { readonly of: 'combiner'; readonly box: BoxId; readonly nth: number }
  | { readonly of: 'battery'; readonly joins: BoxId | 'ac' }
  | { readonly of: 'meter' };

const NTH = /^(?:0|[1-9]\d{0,2})$/;

/** A name of two parts: what the cable is, and what it serves. */
function servedBy(of: string, first: string): CableNamed | null {
  if (of === 'string') return isStringId(first) ? { of, string: first } : null;
  if (of === 'lines') return NTH.test(first) ? { of, nth: Number(first) } : null;
  if (of === 'battery') return first === 'ac' || isBoxId(first) ? { of, joins: first } : null;
  return (of === 'box' || of === 'board') && isBoxId(first) ? { of, box: first } : null;
}

/** A name of three parts: one of the several an inverter may have. */
function oneOfBox(of: string, box: string, which: string): CableNamed | null {
  if (!isBoxId(box)) return null;
  if (of === 'way') return which === '' ? null : { of, box, roof: which };
  return of === 'combiner' && NTH.test(which) ? { of, box, nth: Number(which) } : null;
}

/** A cable's name taken apart; `null` for a text that is none. */
export function cableNamed(name: string): CableNamed | null {
  if (name === 'meter') return { of: 'meter' };
  const [of = '', first = '', second, ...more] = name.split(':');
  if (more.length > 0) return null;
  return second === undefined ? servedBy(of, first) : oneOfBox(of, first, second);
}

export const isCableName = (text: string): text is CableName => cableNamed(text) !== null;

/** The name of a cable: `cableNamed` read back. */
export function cableNameOf(cable: CableNamed): CableName {
  switch (cable.of) {
    case 'string':
      return `string:${cable.string}`;
    case 'way':
      return `way:${cable.box}:${cable.roof}`;
    case 'lines':
      return `lines:${cable.nth}`;
    case 'combiner':
      return `combiner:${cable.box}:${cable.nth}`;
    case 'battery':
      return `battery:${cable.joins}`;
    case 'meter':
      return 'meter';
    default:
      return `${cable.of}:${cable.box}`;
  }
}
