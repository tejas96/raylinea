import type { StringPlaced } from './drawing-string-places';
import type { Extent } from './drawing-view';

/** Which strings stand on which sheet of the string drawing. */

/** More strings on some roofs than these: a sheet for each roof. */
const ROOFS_MOST = 12;
/** The most strings of a sheet of a part of a roof. */
const SHEET_MOST = 24;
/** Smaller than this the marks of a string cannot be read: a sheet of whole roofs, and one of a part. */
const WHOLE_SCALE = 250;
const PART_SCALE = 200;

export interface StringSheet {
  /** The roofs that the sheet shows. */
  readonly roofs: readonly number[];
  readonly strings: readonly StringPlaced[];
  /** `strings`: only as far as its strings reach; `roofs`: the whole of `roofs`. */
  readonly shows: 'roofs' | 'strings';
  /** Other panels of the same roofs, or of the roofs beside them, stand on other sheets. */
  readonly split: boolean;
}

const roofOf = ({ panels }: StringPlaced): number => panels[0]?.roof ?? -1;

/** Its own roofs, and those that a string of them goes on to. */
const roofsWith = (
  roofs: readonly number[],
  strings: readonly StringPlaced[],
): readonly number[] => [
  ...new Set([...roofs, ...strings.flatMap(({ panels }) => panels.map(({ roof }) => roof))]),
];

/** How a sheet of some strings alone would look. */
export interface SheetLook {
  /** As far as their panels reach. */
  readonly reach: (strings: readonly StringPlaced[]) => Extent;
  readonly scaleOf: (extent: Extent) => number;
}

const amid = ([from, to]: readonly [number, number]): number => (from + to) / 2;

/**
 * Many strings as sheets that a person can read: too many, or too far apart, they are cut in two across the
 * longer way, from the top left on. Whoever stands on the roof has the strings round them on one sheet.
 */
function partsOf(
  strings: readonly StringPlaced[],
  look: SheetLook,
): readonly (readonly StringPlaced[])[] {
  const all = look.reach(strings);
  const fits = strings.length <= SHEET_MOST && look.scaleOf(all) <= PART_SCALE;
  if (fits || strings.length < 2) return [strings];
  const across = all.right[1] - all.right[0] > all.up[1] - all.up[0];
  const placed = strings.map((string) => {
    const { right, up } = look.reach([string]);
    return { string, at: across ? amid(right) : -amid(up) };
  });
  const sorted = placed.sort((a, b) => a.at - b.at).map(({ string }) => string);
  const half = Math.ceil(sorted.length / 2);
  return [sorted.slice(0, half), sorted.slice(half)].flatMap((part) =>
    partsOf(
      part.sort((a, b) => a.read.nth - b.read.nth),
      look,
    ),
  );
}

/**
 * The sheets of some roofs: one for all of them where they have few strings and can be read, else one for each
 * roof, and more for a roof with many. `free`: the roofs with panels on no string, which a sheet of a part would
 * not show. Roofs whose panels are all on strings of other roofs stand on the sheets of those.
 */
export function stringSheets(
  roofs: readonly number[],
  strings: readonly StringPlaced[],
  { filled, free }: { readonly filled: ReadonlySet<number>; readonly free: ReadonlySet<number> },
  look: SheetLook,
): readonly StringSheet[] {
  const on = new Set(roofs);
  const mine = strings.filter((string) => on.has(roofOf(string)));
  const onOne = (some: readonly StringPlaced[]) =>
    some.length === 0 ||
    (some.length <= ROOFS_MOST && look.scaleOf(look.reach(some)) <= WHOLE_SCALE);
  if (mine.length === 0 && !roofs.some((roof) => free.has(roof))) return [];
  if (onOne(mine))
    return [{ roofs: roofsWith(roofs, mine), strings: mine, shows: 'roofs', split: false }];
  return roofs
    .filter((roof) => filled.has(roof))
    .flatMap((roof): readonly StringSheet[] => {
      const here = mine.filter((string) => roofOf(string) === roof);
      if (here.length === 0 && !free.has(roof)) return [];
      const whole = { roofs: roofsWith([roof], here), shows: 'roofs', split: true } as const;
      if (onOne(here)) return [{ ...whole, strings: here }];
      return [
        ...partsOf(here, look).map(
          (part): StringSheet => ({ ...whole, strings: part, shows: 'strings' }),
        ),
        ...(free.has(roof) ? [{ ...whole, roofs: [roof], strings: [] }] : []),
      ];
    });
}
