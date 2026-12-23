import { type GroundPoint, type SteelWalkFloor, steelWalkFloorAt } from '@raylinea/domain';
import {
  barCodeOf,
  floorAt,
  type P2,
  pointOf,
  type SteelMade,
  type SteelRoofSite,
  type SteelRowMade,
  steelLowestEndsOf,
} from '@raylinea/domain/studio-kernel';
import { askOf, legFeetOf, plus, pointOn, type SteelGround } from './steel-ground-of';
import type { SteelCamera, SteelUp } from './steel-views-view';
import { steelWalkTo } from './steel-walk-floor';

/**
 * Where the walk under the panels starts: the floors a person may walk on inside
 * their walls, the eye at one end of a table looking along it — far enough back that its first leg
 * shows whole, floor to steel, and none stands in its face — and each place the table's lowest steel
 * is, where the free height is measured from the floor up.
 */

/** A person keeps this far from a wall's inner face as they walk. */
const BODY_M = 0.3;
/** The walk first looks this far ahead. */
const LOOK_AHEAD_M = 4;
/** Feet nearer than this, along the row or across it, stand on one line of legs. */
const LINE_M = 0.05;
/**
 * The eye stands this far before the table's first legs: from a person's eye, a leg that tall shows
 * whole, floor to steel, under the bars over the map; nearer, its foot falls off the screen.
 */
const BACK_M = 3.6;
/** The eye stands this far beside the line of legs it looks along, so the first leg is just off the middle. */
const ASIDE_M = 0.4;
const UPRIGHTS = new Set([barCodeOf('leg'), barCodeOf('post')]);

/** The floors a person may walk on: each roof with steel, inside its walls, at its floor's height. */
export function walkFloorsOf(ground: SteelGround): SteelWalkFloor[] {
  const seen = new Set<number>();
  const floors: SteelWalkFloor[] = [];
  for (const ask of ground.asks) {
    const roof: SteelRoofSite | undefined = ground.site.roofs[ask.roof];
    const deck = ask.sides[0]?.table.deck;
    if (roof === undefined || deck === undefined || seen.has(ask.roof)) continue;
    seen.add(ask.roof);
    const n = roof.ring.length;
    const middle: P2 = [
      roof.ring.reduce((sum, p) => sum + p[0], 0) / Math.max(1, n),
      roof.ring.reduce((sum, p) => sum + p[1], 0) / Math.max(1, n),
    ];
    floors.push({
      ring: roof.ring.map(([east, north]) => ({ east, north })),
      inM: roof.ring.map((_, side) => (roof.sideIn[side] ?? 0) + BODY_M),
      upM: floorAt(roof, deck, middle[0], middle[1]),
    });
  }
  return floors;
}

/** The lines a table's legs stand on, one way: their places, near ones as one, in order. */
function legLinesOf(places: readonly number[]): number[] {
  const lines: number[] = [];
  for (const at of [...places].sort((a, b) => a - b)) {
    const last = lines.at(-1);
    if (last === undefined || at - last > LINE_M) lines.push(at);
  }
  return lines;
}

const dot = (p: P2, way: P2) => p[0] * way[0] + p[1] * way[1];
const groundOf = (p: P2): GroundPoint => ({ east: p[0], north: p[1] });

/** Where the eye stands, on which floor, and where it looks. */
interface EyeSpot {
  readonly at: P2;
  /** The floor's height under it; `null`: no floor reached, the table's own floor. */
  readonly upM: number | null;
  readonly look: P2;
}

/**
 * Where the eye stands at a table: beside the line of legs that holds its lowest steel, a little in
 * towards the table, and `BACK_M` before the first legs along the rows — at whichever end the floor
 * lets it stand back further, a wall stopping it at its face — looking along the rows at the table.
 * So the first leg stands whole a little off the middle of the look, and none in its face.
 */
function eyeSpotOf(
  feet: readonly P2[],
  way: P2,
  low: P2 | null,
  floors: readonly SteelWalkFloor[],
): EyeSpot {
  const across: P2 = [-way[1], way[0]];
  const alongs = legLinesOf(feet.map((p) => dot(p, way)));
  const acrosses = legLinesOf(feet.map((p) => dot(p, across)));
  const first = alongs[0] ?? 0;
  const last = alongs.at(-1) ?? first;
  const lowAt = low === null ? (acrosses[0] ?? 0) : dot(low, across);
  const k = acrosses.reduce(
    (best, at, i) => (Math.abs(at - lowAt) < Math.abs((acrosses[best] ?? 0) - lowAt) ? i : best),
    0,
  );
  const line = acrosses[k] ?? 0;
  const inner = acrosses[k + 1] ?? acrosses[k - 1];
  const towards = inner === undefined ? 1 : Math.sign(inner - line);
  const room = inner === undefined ? ASIDE_M : Math.min(ASIDE_M, Math.abs(inner - line) / 2);
  const side = line + towards * room;
  const under = plus(plus([0, 0], way, (first + last) / 2), across, side);
  // Back on the table's own floor only: never over a wall onto a roof below.
  const own = steelWalkFloorAt(floors, groundOf(under));
  const ends = ([1, -1] as const).map((ahead) => {
    const want = plus(plus([0, 0], way, ahead > 0 ? first - BACK_M : last + BACK_M), across, side);
    const landed = own === null ? null : steelWalkTo([own], groundOf(under), groundOf(want));
    const at: P2 = landed === null ? under : [landed.at.east, landed.at.north];
    const back = ahead > 0 ? first - dot(at, way) : dot(at, way) - last;
    return { at, upM: landed?.upM ?? null, look: plus(at, way, ahead * LOOK_AHEAD_M), back };
  });
  return ends.reduce((best, end) => (end.back > best.back ? end : best));
}

/** The table's lowest steel, each place from the floor up, and its legs from foot to top. */
function freeOf(ground: SteelGround, made: SteelMade, table: SteelRowMade) {
  const ask = askOf(ground, table.index);
  const lowest = ask === undefined ? [] : steelLowestEndsOf(made, ground.site, ask, table);
  const at: SteelUp[] = lowest.map(({ at: [east, north, upM], floorM }) => ({
    a: { east, north, upM: floorM },
    b: { east, north, upM },
  }));
  const legs: SteelUp[] = [];
  for (let i = table.bars[0]; i < table.bars[1]; i++) {
    if (!UPRIGHTS.has(made.bars.kind[i] as number)) continue;
    const [from, to] = [pointOf(made.bars.from, i), pointOf(made.bars.to, i)];
    legs.push({
      a: { east: from[0], north: from[1], upM: from[2] },
      b: { east: to[0], north: to[1], upM: to[2] },
    });
  }
  return { at, legs };
}

/** The table the walk starts under, and where the eye stands under it. */
export interface SteelWalkStart {
  readonly row: number;
  /** Its panel rows, the lead first. */
  readonly rows: readonly string[];
  readonly freeM: number;
  readonly walkUnder: boolean;
  readonly camera: Extract<SteelCamera, { kind: 'walk' }>;
}

/**
 * Where the walk starts: at the walk-under table with the least free height, else at the table with
 * the most; the eye `eyeM` over the floor at one end of it, looking along its rows (`eyeSpotOf`).
 */
export function steelWalkStartOf(
  ground: SteelGround,
  made: SteelMade,
  walkUnder: (rows: readonly string[]) => boolean,
  eyeM: number,
): SteelWalkStart | null {
  const tables = made.rows.filter((row) => row.legs > 0 && row.lowestM !== null);
  const under = tables.filter((row) => walkUnder(row.rows));
  const free = (row: (typeof tables)[number]) => row.lowestM ?? 0;
  const pick = (under.length > 0 ? under : tables).reduce<(typeof tables)[number] | null>(
    (best, row) =>
      best === null || (under.length > 0 ? free(row) < free(best) : free(row) > free(best))
        ? row
        : best,
    null,
  );
  const feet = pick === null ? [] : legFeetOf(made, pick.index);
  const ask = pick === null ? undefined : askOf(ground, pick.index);
  const a = ask?.sides[0]?.table.a;
  if (pick === null || feet.length === 0 || a === undefined) return null;
  const long = Math.hypot(a[0], a[1]) || 1;
  const floors = walkFloorsOf(ground);
  const steelUp = freeOf(ground, made, pick);
  // The lowest place of its steel: the eye stands by the line of legs that holds it.
  const low = steelUp.at.reduce<SteelUp | null>(
    (best, up) => (best === null || up.b.upM - up.a.upM < best.b.upM - best.a.upM ? up : best),
    null,
  );
  const eye = eyeSpotOf(
    feet,
    [a[0] / long, a[1] / long],
    low === null ? null : [low.a.east, low.a.north],
    floors,
  );
  const stood = pointOn(ground, pick.index, eye.at);
  const upM = (eye.upM ?? stood.upM) + eyeM;
  return {
    row: pick.index,
    rows: pick.rows,
    freeM: free(pick),
    walkUnder: under.length > 0,
    camera: {
      kind: 'walk',
      eye: { ...stood, upM },
      eyeM,
      look: { east: eye.look[0], north: eye.look[1], upM },
      floors,
      free: { metres: free(pick), ...steelUp },
    },
  };
}
