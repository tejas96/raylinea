import type { StudioDocument } from './document';
import type { TablePlaced } from './drawing-placed';
import type { PlanAsk } from './drawing-plan';
import { between, type FromSide, fromSide } from './drawing-side';
import { type Across, acrossOf } from './drawing-view';
import type { GroundPoint } from './ground';
import type { ModelPoint, ScenePart } from './roof-scene';

/** Where a house is cut for its section, and what of the house the cut runs through. */

export interface SectionCut {
  /** The way that a person looks who stands before the cut. */
  readonly upDeg: number;
  /** How far that way the cut lies. */
  readonly atM: number;
}

const WHOLE = 360;
const HALF = 180;
const QUARTER = 90;
const TENTHS = 10;

/** A way in tenths of a degree. */
const wayOf = (deg: number) =>
  Math.round((((deg % WHOLE) + WHOLE) % WHOLE) * TENTHS) % (WHOLE * TENTHS);

/** The way that the low edge of the most panels looks: tables that look the other way stand on one line with them. */
function slopeOf(tables: readonly TablePlaced[]): number {
  const votes = new Map<number, number>();
  for (const { row, panels } of tables) {
    const way = wayOf(row.turnDeg);
    votes.set(way, (votes.get(way) ?? 0) + panels.length);
  }
  let best = { way: 0, line: 0, own: 0 };
  for (const [way, own] of votes) {
    const line = own + (votes.get(wayOf(way / TENTHS + HALF)) ?? 0);
    if (line > best.line || (line === best.line && own > best.own)) best = { way, line, own };
  }
  return best.way / TENTHS;
}

/** A cut this near the end of a table does not show it. */
const END_M = 0.05;

/**
 * The cut up the slope of the most panels, where it runs through the most tables of that slope; of two such the one
 * through more other tables, then the nearer to the middle.
 */
export function cutOf(tables: readonly TablePlaced[]): SectionCut {
  const slope = slopeOf(tables);
  // The low edge stands at the left.
  const upDeg = (slope + QUARTER) % WHOLE;
  const ways = [wayOf(slope), wayOf(slope + HALF)];
  const across = acrossOf(upDeg);
  const farOf = (ring: readonly GroundPoint[]) => {
    const far = ring.map((at) => across(at).up);
    return [Math.min(...far), Math.max(...far)] as const;
  };
  const spans = tables.map(({ ring }) => farOf(ring));
  const middle =
    (spans.reduce((least, [from]) => Math.min(least, from), Number.POSITIVE_INFINITY) +
      spans.reduce((most, [, to]) => Math.max(most, to), Number.NEGATIVE_INFINITY)) /
    2;
  // Through the middle of a panel, not between two.
  const places = new Set(
    tables.flatMap(({ panels }) =>
      panels.map((panel) => {
        const [from, to] = farOf(panel);
        return Math.round((from + to) / 2 / END_M) * END_M;
      }),
    ),
  );
  // Any table along the slope is worth more than all that are only cut along their length.
  const worth = tables.map(({ row }) =>
    ways.includes(wayOf(row.turnDeg)) ? tables.length + 1 : 1,
  );
  let best = { atM: middle, many: 0 };
  for (const atM of places) {
    let many = 0;
    spans.forEach(([from, to], i) => {
      if (atM > from + END_M && atM < to - END_M) many += worth[i] ?? 0;
    });
    const nearer = Math.abs(atM - middle) < Math.abs(best.atM - middle);
    if (many > best.many || (many === best.many && nearer)) best = { atM, many };
  }
  return { upDeg, atM: best.atM };
}

/** Where the sides of a ring go through the cut, from left to right. */
export function crossingsOf(
  rings: readonly (readonly FromSide[])[],
  atM: number,
): readonly FromSide[] {
  return rings
    .flatMap((ring) =>
      ring.flatMap((to, i) => {
        const from = ring[(i || ring.length) - 1] as FromSide;
        const [before, now] = [from.farM - atM, to.farM - atM];
        return before >= 0 === now >= 0 ? [] : [between(from, to, before / (before - now))];
      }),
    )
    .sort((a, b) => a.right - b.right);
}

/** What lies in the cut between two of its crossings, one after the other. */
const pairsOf = (all: readonly FromSide[]): readonly (readonly [FromSide, FromSide])[] =>
  all.flatMap((from, i) => {
    const to = all[i + 1];
    return i % 2 === 1 || to === undefined ? [] : [[from, to] as const];
  });

/** From where to where an outline lies in the cut. */
export const spansIn = (
  ring: readonly GroundPoint[],
  { upDeg, atM }: SectionCut,
): readonly (readonly [number, number])[] => {
  const see = fromSide(upDeg);
  const seen = ring.map((at) => see({ ...at, up: 0 }));
  return pairsOf(crossingsOf([seen], atM)).map(([from, to]) => [from.right, to.right] as const);
};

/** A solid of the house where it is cut. */
export interface CutSolid {
  readonly roof: number;
  readonly part: ScenePart;
  readonly from: number;
  readonly to: number;
  readonly footM: number;
  readonly topM: number;
  /** Its foot from left to right, then its top back again. */
  readonly ring: readonly [Across, Across, Across, Across];
}

export interface HouseCut {
  readonly solids: readonly CutSolid[];
  /** The sloped roofs and the walls under them, each a line. */
  readonly lines: readonly (readonly [Across, Across])[];
  /** What lies between a sloped roof and the walls that carry it. */
  readonly lofts: readonly (readonly Across[])[];
}

/** The house where it is cut. */
export function houseCut(
  { scene }: Pick<PlanAsk, 'scene'>,
  roofs: ReadonlySet<number>,
  { upDeg, atM }: SectionCut,
): HouseCut {
  const see = fromSide(upDeg);
  const level = (ring: readonly GroundPoint[], rise?: readonly number[]) =>
    ring.map((at, i) => see({ ...at, up: rise?.[i] ?? 0 }));
  const seen = (ring: readonly ModelPoint[]) => ring.map(see);
  const solids = scene.prisms.flatMap(({ roof, part, outer, holes, footM, topM, rise }) => {
    if (!roofs.has(roof)) return [];
    const rings = [level(outer, rise), ...holes.map((hole) => level(hole))];
    return pairsOf(crossingsOf(rings, atM)).map(
      ([from, to]): CutSolid => ({
        ...{ roof, part, from: from.right, to: to.right },
        footM: footM + Math.min(from.up, to.up),
        topM: topM + Math.max(from.up, to.up),
        ring: [
          { right: from.right, up: footM + from.up },
          { right: to.right, up: footM + to.up },
          { right: to.right, up: topM + to.up },
          { right: from.right, up: topM + from.up },
        ],
      }),
    );
  });
  const sloped = scene.faces
    .filter(({ roof }) => roofs.has(roof))
    .flatMap(({ roof, corners, holes }) =>
      pairsOf(crossingsOf([corners, ...holes].map(seen), atM)).map(([from, to]) => ({
        roof,
        line: [from, to] as const,
      })),
    );
  const lofts = sloped.flatMap(({ roof, line: [from, to] }) =>
    solids.flatMap((solid) => {
      const [left, right] = [Math.max(from.right, solid.from), Math.min(to.right, solid.to)];
      if (solid.roof !== roof || solid.part !== 'body' || right <= left) return [];
      const upAt = (at: number) =>
        between(from, to, (at - from.right) / (to.right - from.right)).up;
      return [
        [
          { right: left, up: solid.topM },
          { right, up: solid.topM },
          { right, up: upAt(right) },
          { right: left, up: upAt(left) },
        ],
      ];
    }),
  );
  const walls = scene.walls
    .filter(({ roof }) => roofs.has(roof))
    .flatMap(({ from, to, footM, fromTopM, toTopM }) => {
      const [top] = crossingsOf(
        [
          seen([
            { ...from, up: fromTopM },
            { ...to, up: toTopM },
          ]),
        ],
        atM,
      );
      return top === undefined ? [] : [[{ right: top.right, up: footM }, top] as const];
    });
  return { solids, lofts, lines: [...sloped.map(({ line }) => line), ...walls] };
}

/** The parts of a design that some of its roofs have. */
export function onRoofs(
  { document, facts, scene, tables }: PlanAsk,
  roofs: ReadonlySet<number>,
): PlanAsk {
  const own = <Part extends { readonly roof: number }>(parts: readonly Part[]) =>
    parts.filter(({ roof }) => roofs.has(roof));
  const { prisms, faces, walls } = scene;
  return {
    ...{ document, facts, tables: own(tables) },
    scene: { ...scene, prisms: own(prisms), faces: own(faces), walls: own(walls) },
  };
}

/** The corners of a roof of the design. */
export const cornersOfRoof = (
  { roofs }: Pick<StudioDocument, 'roofs'>,
  index: number,
): readonly GroundPoint[] => roofs[index]?.corners ?? [];
