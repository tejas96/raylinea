import type { StudioDocument } from './document';
import { stoodOf } from './drawing-standing';
import type { GroundPoint } from './ground';
import type { HandSegment } from './panel-work-hand';
import { belongsTo, roofKindOf } from './roof-kind';
import { LEVEL_M, type RoofFacts, roofFloorM } from './roof-levels';
import { besideSides, edgesOf } from './roof-open-edges';
import { parapetInsidesOf } from './roof-parapet-inside';
import { farFromEdge, MET_M } from './roof-polygons';
import type { RoofScene } from './roof-scene';

/** What a person on a roof walks up to there: its walls, its bare edges, and what stands in the way. */

export interface Wall {
  readonly line: HandSegment;
  readonly beside:
    | { readonly is: 'table'; readonly number: number }
    | { readonly is: 'thing' }
    | { readonly is: 'edge' };
  /** What it is a side of: the side that sees it and it are one gap. */
  readonly of: string;
  /** The whole outline of a thing: a table may stand over it, and then no gap starts there. */
  readonly ring?: readonly GroundPoint[];
}

/** Roofs that a person walks on as on one: of one height, with no wall between them. */
export interface Floor {
  readonly roofs: readonly number[];
  readonly walls: readonly Wall[];
}

/** Something lower is stepped over. */
const LOW_M = 0.1;

export const between = ([a, b]: HandSegment, share: number): GroundPoint => ({
  east: a.east + (b.east - a.east) * share,
  north: a.north + (b.north - a.north) * share,
});

export const sidesOf = (ring: readonly GroundPoint[]): readonly HandSegment[] =>
  ring.map((a, i): HandSegment => [a, ring[(i + 1) % ring.length] as GroundPoint]);

const wallsOf = (ring: readonly GroundPoint[], of: string): readonly Wall[] =>
  sidesOf(ring).map((line) => ({ line, beside: { is: 'thing' }, of, ring }));

/** The stretches of a roof's outline that have a wall. */
const walledOf = (
  document: StudioDocument,
  index: number,
  facts: RoofFacts,
): readonly HandSegment[] => {
  const sides = sidesOf(document.roofs[index]?.corners ?? []);
  return edgesOf(document, index, facts).flatMap((stretches, side) =>
    stretches.flatMap(({ wall, from, to }): HandSegment[] => {
      const line = sides[side];
      return wall && line !== undefined ? [[between(line, from), between(line, to)]] : [];
    }),
  );
};

/** A stretch of an outline with no wall, and the roof that goes on there at one height; `null`: the roof ends. */
interface Open {
  readonly line: HandSegment;
  readonly on: number | null;
}

function openOf(
  document: StudioDocument,
  index: number,
  facts: RoofFacts,
  walled: readonly (readonly HandSegment[])[],
): readonly Open[] {
  const sides = sidesOf(document.roofs[index]?.corners ?? []);
  const own = edgesOf(document, index, facts);
  const floorM = roofFloorM(document, index, facts);
  return besideSides(document, index, facts).flatMap((stretches, side) =>
    stretches.flatMap(({ from, to, other }): Open[] => {
      const line = sides[side];
      const amid = (from + to) / 2;
      const hasWall = own[side]?.some((each) => each.wall && each.from <= amid && amid <= each.to);
      if (line === undefined || hasWall) return [];
      const goesOn =
        other !== null &&
        Math.abs(roofFloorM(document, other, facts) - floorM) <= LEVEL_M &&
        !walled[other]?.some((wall) => farFromEdge(between(line, amid), wall) <= MET_M);
      return [{ line: [between(line, from), between(line, to)], on: goesOn ? other : null }];
    }),
  );
}

/** The faces of the wall round a hole, which stands on the roof beside it. */
const rimsOf = ({ prisms }: Pick<RoofScene, 'prisms'>, hole: number) =>
  prisms.flatMap(({ part, roof, outer }) => (part === 'parapet' && roof === hole ? [outer] : []));

/** The floors of a design, each with what is in the way on it but its tables. */
export function floorsOf(
  document: StudioDocument,
  facts: RoofFacts,
  scene: Pick<RoofScene, 'prisms'>,
): readonly Floor[] {
  const { roofs } = document;
  const walled = roofs.map((_, i) => walledOf(document, i, facts));
  const open = roofs.map((roof, i) =>
    roofKindOf(roof) === 'hole' ? [] : openOf(document, i, facts, walled),
  );
  const beside = roofs.map((): number[] => []);
  open.forEach((stretches, i) => {
    for (const { on } of stretches) {
      if (on === null) continue;
      beside[i]?.push(on);
      beside[on]?.push(i);
    }
  });
  const insides = parapetInsidesOf(document, facts);
  const things = stoodOf(document).filter(({ highM }) => highM > LOW_M);
  const seen = new Set<number>();
  return roofs.flatMap((_, first): Floor[] => {
    if (seen.has(first)) return [];
    const own = [first];
    seen.add(first);
    for (const at of own) {
      for (const next of beside[at] ?? []) {
        if (seen.has(next)) continue;
        seen.add(next);
        own.push(next);
      }
    }
    const isOwn = (roof: number | null) => roof !== null && own.includes(roof);
    const ids = new Set(own.map((i) => roofs[i]?.id));
    const edge = (line: HandSegment): Wall => ({
      ...{ line, beside: { is: 'edge' }, of: `edge:${first}` },
    });
    return [
      {
        roofs: own,
        walls: [
          ...insides.flatMap(({ from, to, owner }) =>
            owner.kind === 'roof' && isOwn(owner.roof) ? [edge([from, to])] : [],
          ),
          ...own.flatMap((i) =>
            (open[i] ?? []).flatMap(({ line, on }) => (on === null ? [edge(line)] : [])),
          ),
          // What stands on a roof is in the way there, and so is a hole in it, with the wall round it.
          ...roofs.flatMap((roof, i) =>
            isOwn(i) || !isOwn(belongsTo(document, roof))
              ? []
              : [roof.corners, ...(roofKindOf(roof) === 'hole' ? rimsOf(scene, i) : [])].flatMap(
                  (ring) => wallsOf(ring, `roof:${i}`),
                ),
          ),
          ...things.flatMap(({ id, on, ring }) =>
            on !== null && ids.has(on) ? wallsOf(ring, id) : [],
          ),
        ],
      },
    ];
  });
}
