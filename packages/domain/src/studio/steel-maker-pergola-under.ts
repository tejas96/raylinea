import { placeOn, raised3, type SteelNote, type SteelPieces, UP } from './steel-maker';
import { floorAt } from './steel-maker-floor';
import {
  inRing,
  type P2,
  type SteelRoofSite,
  type SteelRowAsk,
  type SteelSite,
} from './steel-maker-input';

/**
 * What stands under a pergola: a stair room or a tank keeps the pergola's free height
 * over it (`walkUnderFreeOf`), or the pergola steps up there; and the rain, led by a gutter along its
 * low edge to a down-pipe on its first front post, where the frame says so.
 */

/** One pergola as its lead row draws it: the rows' stretch along the lead's row, how deep, and their posts. */
export interface PergolaPlan {
  /** The row that draws its posts, beams and rain, by id. */
  readonly lead: string;
  readonly x0: number;
  readonly x1: number;
  /** To the top of its deepest row, up the lead's table. */
  readonly deep: number;
  /** Where this row's first panel edge stands along the lead's row. */
  readonly at: number;
}

/**
 * A stair room or a tank under a pergola keeps the free height over it, or the pergola steps up
 * there: `under` is the beams' underside out of the panels' back, `free` the height kept.
 */
export function overThings(
  site: SteelSite,
  ask: SteelRowAsk,
  plan: PergolaPlan,
  { under: hUnder, free }: { readonly under: number; readonly free: number },
  notes: SteelNote[],
) {
  const roof = site.roofs[ask.roof];
  const table = ask.sides[0]?.table;
  if (roof === undefined || table === undefined) return;
  const ring: P2[] = [
    [plan.x0, 0],
    [plan.x1, 0],
    [plan.x1, plan.deep],
    [plan.x0, plan.deep],
  ].map(([x, s]) => {
    const p = placeOn(table, x as number, s as number, 0);
    return [p[0], p[1]];
  });
  for (const off of roof.keepOff) {
    if (off.why !== 'thing' || off.heightM === undefined || off.ring.length === 0) continue;
    const c: P2 = [
      off.ring.reduce((q, p) => q + p[0], 0) / off.ring.length,
      off.ring.reduce((q, p) => q + p[1], 0) / off.ring.length,
    ];
    if (!inRing(ring, c[0], c[1])) continue;
    const ua = [table.a[0], table.a[1]];
    const uu = [table.u[0], table.u[1]];
    const d = [c[0] - table.corner[0], c[1] - table.corner[1]];
    const det = (ua[0] as number) * (uu[1] as number) - (ua[1] as number) * (uu[0] as number);
    const x = ((d[0] as number) * (uu[1] as number) - (d[1] as number) * (uu[0] as number)) / det;
    const s = ((ua[0] as number) * (d[1] as number) - (ua[1] as number) * (d[0] as number)) / det;
    const under =
      placeOn(table, x, s, hUnder)[2] - floorAt(roof, table.deck, c[0], c[1]) - off.heightM;
    if (under < free - 1e-6)
      notes.push({
        kind: 'over_thing',
        m: under,
        ...(off.id === undefined ? {} : { thing: off.id }),
      });
  }
}

/** A gutter along the low edge with a down-pipe on the first front post, where the rain is led so. */
export function rain(
  pieces: SteelPieces,
  ask: SteelRowAsk,
  roof: SteelRoofSite,
  plan: PergolaPlan,
  firstPost: number,
  hBeam: number,
) {
  const table = ask.sides[0]?.table;
  if (ask.frame.pergola?.rain !== 'gutter' || table === undefined) return;
  const long = plan.x1 - plan.x0;
  pieces.spot('gutter', placeOn(table, (plan.x0 + plan.x1) / 2, 0, hBeam), UP, table.a, { long });
  const top = placeOn(table, firstPost, 0, hBeam);
  const drop = top[2] - floorAt(roof, table.deck, top[0], top[1]);
  pieces.spot('downpipe', raised3(top, -drop / 2), table.a, [0, 0, -1], { long: drop });
}
