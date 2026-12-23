import type { CableWay, WiringCables } from './cables';
import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { SteelWalk } from './steel-ground';

/** The cables that go over a walkway (`T-M05-006`): a person walks there, so each needs a small bridge. */

const sideOf = (a: GroundPoint, b: GroundPoint, at: GroundPoint): number =>
  (b.east - a.east) * (at.north - a.north) - (b.north - a.north) * (at.east - a.east);

/** Whether two straight pieces cross. */
const cross = (a: GroundPoint, b: GroundPoint, c: GroundPoint, d: GroundPoint): boolean =>
  sideOf(a, b, c) * sideOf(a, b, d) < 0 && sideOf(c, d, a) * sideOf(c, d, b) < 0;

function goesOver({ from, pieces }: CableWay, walks: readonly SteelWalk[]): boolean {
  let at: GroundPoint = from;
  for (const { to } of pieces) {
    const here = at;
    at = to;
    const over = walks.some(({ line }) =>
      line.some((a, i) => {
        const b = line[i + 1];
        return b !== undefined && cross(here, to, a, b);
      }),
    );
    if (over) return true;
  }
  return false;
}

/** How many cables of a wiring cross the middle of a walkway of the design. */
export function cablesOverWalks(
  { steel }: Pick<StudioDocument, 'steel'>,
  { strings, grid }: Pick<WiringCables, 'strings' | 'grid'>,
): number {
  const walks = steel?.walks ?? [];
  if (walks.length === 0) return 0;
  const ways = [...strings.map(({ ends }) => ends), ...grid.map(({ way }) => [way])];
  return ways.filter((mine) => mine.some((way) => goesOver(way, walks))).length;
}
