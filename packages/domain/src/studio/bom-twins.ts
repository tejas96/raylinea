import { keyOf } from './bom-lines';
import type { ShownBom, ShownLine } from './shown-bom';

/** The red and the black cable: bought as one pair, two lines of the BOM. */

const TWINS: Readonly<Record<string, string>> = {
  'dc/dc_red': 'dc/dc_black',
  'dc/dc_black': 'dc/dc_red',
  'dc/combiner_red': 'dc/combiner_black',
  'dc/combiner_black': 'dc/combiner_red',
  'dc/battery_red': 'dc/battery_black',
  'dc/battery_black': 'dc/battery_red',
};

/** The wastage typed on either of two cables; on the other it may be the design's own, which no change holds. */
const wastedAlike = (a: ShownLine, b: ShownLine): boolean => {
  const [one, other] = [a.change?.wastage, b.change?.wastage];
  return one || other ? (one?.n ?? a.wastage) === (other?.n ?? b.wastage) : true;
};

const boughtAlike = (a: ShownLine, b: ShownLine): boolean => {
  const [one, other] = [a, b].map(({ change }) =>
    JSON.stringify([change?.extra ?? 0, change?.size ?? null, change?.unit ?? null]),
  );
  return one === other && wastedAlike(a, b);
};

/**
 * The black cable of a red one, or the red of a black: one size, one metal and one cover in the design. `same`:
 * a person has them the same.
 */
export function twinOf(
  { groups }: Pick<ShownBom, 'groups'>,
  shown: ShownLine,
): { readonly key: string; readonly same: boolean } | null {
  const { line } = shown;
  const part = line === null ? undefined : TWINS[line.part];
  if (line === null || part === undefined || !('size' in line.name)) return null;
  const key = keyOf(part, line);
  const twin = groups
    .flatMap(({ lines }) => lines)
    .find(
      (each) => each.line !== null && keyOf(part, each.line) === key && each.line.part === part,
    );
  return twin === undefined ? null : { key: twin.key, same: boughtAlike(shown, twin) };
}
