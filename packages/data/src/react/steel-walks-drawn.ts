import {
  type GroundPoint,
  type ModelPoint,
  type RoofScene,
  type SteelMarketFacts,
  type SteelWalk,
  type StudioDocument,
  sideGuarded,
  type WalkDraft,
  type WalkId,
  type WalkLeg,
  type WalkMadeName,
  type WalkRoof,
  type WalkSite,
  walkAlongOf,
  walkCarriersOf,
  walkEndOf,
  walkLengthOf,
  walkNearestOn,
  walkRailHeightOf,
  walkStairsBeside,
  walkStairsOf,
  walkUpOf,
} from '@raylinea/domain';
import { floorUpAt } from './steel-walks-site-of';
import type { WalkDrawn, WalksDrawn } from './steel-walks-view';

/**
 * What the scene draws of the walkways: each on its roof at its own height, its rails
 * and toe boards, its posts or the brackets on the legs, its ladder or stairs; the paths offered as glass;
 * the ends and corners of the one being shaped; the points tapped while one is drawn.
 */

/** A walking surface stands this far over what it lies on, so it shows over the roof. */
const SURFACE_M: Readonly<Record<WalkDrawn['look'], number>> = {
  grating: 0.03,
  pads: 0.03,
  pavers: 0.05,
  path: 0.01,
  steps: 0.06,
};
/** A rail where the market names no height. */
const RAIL_START_M = 1;

const lookOf = (kind: string): WalkDrawn['look'] => {
  if (kind === 'path' || kind === 'pavers' || kind === 'pads' || kind === 'steps') return kind;
  return 'grating';
};

interface DrawnFacts {
  readonly document: StudioDocument;
  readonly scene: RoofScene;
  readonly site: WalkSite;
  readonly facts: SteelMarketFacts;
}

function postsOf(
  walk: WalkDraft,
  line: readonly ModelPoint[],
  floor: readonly number[],
  f: DrawnFacts,
) {
  if (walk.heightM === undefined) return [];
  const long = walkLengthOf(walk.line);
  const up = (m: number) => {
    const { at } = walkAlongOf(walk.line, m);
    const near = walkNearestOn(walk.line, at);
    const i = Math.min(
      line.length - 1,
      Math.max(0, Math.round((near.m / Math.max(long, 1e-6)) * (line.length - 1))),
    );
    return { at, top: line[i]?.up ?? 0, floor: floor[i] ?? 0 };
  };
  if (walk.fix === 'legs') {
    return walkCarriersOf(walk, f.site.legs).map((i) => {
      const near = walkNearestOn(walk.line, (f.site.legs[i] as WalkLeg).at);
      const at = up(near.m);
      return { at: { ...at.at, up: at.top }, downM: 0 };
    });
  }
  const count = Math.ceil(long / f.facts.walkway.build.stringerSpanM);
  return Array.from({ length: count + 1 }, (_, i) => {
    const at = up((long * i) / count);
    return { at: { ...at.at, up: at.top }, downM: at.top - at.floor };
  });
}

/** Its ladder or stairs, down from the end they stand at; none for a roof door, or stairs inside the building. */
function upDrawnOf(
  walk: WalkDraft,
  line: readonly ModelPoint[],
  floor: readonly number[],
  roof: WalkRoof | undefined,
): WalkDrawn['up'] {
  const up = walkUpOf(walk);
  if (up === null || up.kind === 'door') return null;
  const { at, out, last } = walkEndOf(walk.line, up.at);
  const i = last ? line.length - 1 : 0;
  // A raised walkway's way up comes down to its roof; one at a sheet roof's eave, to the ground.
  const raised = walk.heightM !== undefined;
  if (!raised && up.kind === 'stairs' && !walkStairsBeside(walk.line, up.at, roof?.ring ?? []))
    return null;
  const downM = walk.heightM?.metres ?? roof?.upM ?? 0;
  return {
    at: { ...at, up: (raised ? line[i]?.up : floor[i]) ?? 0 },
    out,
    downM,
    stairs: up.kind === 'stairs' ? walkStairsOf(downM) : null,
    cage: up.guard === 'cage',
  };
}

function drawnOf(
  walk: WalkDraft,
  id: string,
  f: DrawnFacts,
  look: { picked: boolean; offer: boolean },
): WalkDrawn | null {
  const roof = f.document.roofs.findIndex((one) => one.id === walk.on);
  if (roof < 0) return null;
  const kind = lookOf(walk.kind);
  const floor = walk.line.map((at) => floorUpAt(f.scene, roof, at));
  const raise = (walk.heightM?.metres ?? 0) + SURFACE_M[kind];
  const line = walk.line.map((at, i) => ({ ...at, up: (floor[i] ?? 0) + raise }));
  const guards = f.site.guards;
  const own = (side: 1 | -1, edge: string) => edge === 'rail' && !sideGuarded(walk, side, guards);
  const rule = f.facts.walkway.rule;
  const railM = walkRailHeightOf(walk.heightM?.metres ?? 0, rule) ?? RAIL_START_M;
  return {
    id,
    look: kind,
    made: typeof walk.made === 'object' ? 'own' : (walk.made as WalkMadeName),
    line,
    floor,
    widthM: walk.widthM.metres,
    rails: {
      left: own(-1, walk.edges.left),
      right: own(1, walk.edges.right),
      start: walk.edges.start === 'rail',
      end: walk.edges.end === 'rail',
      toeLeft: walk.edges.toe.left,
      toeRight: walk.edges.toe.right,
      heightM: railM,
    },
    posts: postsOf(walk, line, floor, f),
    up: upDrawnOf(
      walk,
      line,
      floor,
      f.site.roofs.find((one) => one.id === walk.on),
    ),
    ...look,
  };
}

export function walksDrawnOf(
  input: DrawnFacts & {
    readonly walks: readonly SteelWalk[];
    readonly offers: readonly { readonly key: string; readonly draft: WalkDraft }[];
    readonly picked: WalkId | null;
    readonly shaping: SteelWalk | null;
    readonly draft: { readonly on: string; readonly points: readonly GroundPoint[] } | null;
    /** Where *Split here* cuts the walkway being shaped. */
    readonly cut: GroundPoint | null;
  },
): WalksDrawn {
  const walks = [
    ...input.walks.map((walk) =>
      drawnOf(walk, walk.id, input, { picked: walk.id === input.picked, offer: false }),
    ),
    ...input.offers.map(({ key, draft }) =>
      drawnOf(draft, key, input, { picked: false, offer: true }),
    ),
  ].filter((one): one is WalkDrawn => one !== null);
  const shaping = input.shaping;
  const roofOf = (on: string) => input.document.roofs.findIndex((one) => one.id === on);
  const lift = (on: string, at: GroundPoint, by: number): ModelPoint => ({
    ...at,
    up: floorUpAt(input.scene, roofOf(on), at) + by,
  });
  const handles =
    shaping === null
      ? []
      : [
          ...shaping.line.map((at, index) => ({
            index,
            at: lift(shaping.on, at, shaping.heightM?.metres ?? 0),
            join: false,
          })),
          ...(shaping.joins ?? [])
            .filter((join) => join.piece === undefined)
            .map((join) => ({
              index: -1,
              at: lift(
                shaping.on,
                walkAlongOf(shaping.line, join.at).at,
                shaping.heightM?.metres ?? 0,
              ),
              join: true,
            })),
        ];
  const { draft, cut } = input;
  return {
    walks,
    handles,
    draft: draft === null ? null : draft.points.map((at) => lift(draft.on, at, 0)),
    cut:
      shaping === null || cut === null ? null : lift(shaping.on, cut, shaping.heightM?.metres ?? 0),
  };
}
