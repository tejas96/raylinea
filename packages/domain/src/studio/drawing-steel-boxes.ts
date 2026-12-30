import { MM_PER_M } from '../format/measurement';
import type { StudioDocument } from './document';
import type { SteelAsked } from './drawing-loads-seen';
import type { TablePlaced } from './drawing-placed';
import { PANEL_THICK_M } from './panel-model';
import { rowCornersUp } from './rod-stand';
import type { RoofScene } from './roof-scene';
import {
  barKindOf,
  barSizeKey,
  cross3,
  dot3,
  footAt,
  minus3,
  plus3,
  pointOf,
  SPOT_LENGTHS,
  type SteelMade,
  type SteelRowMade,
  type SteelSpotKind,
  sizeAt,
  sizeB,
  sizeH,
  spotFootKey,
  spotKindOf,
  times3,
  UP,
  unit3,
  type V3,
} from './steel-maker';
import { BEAM_DRAWN_M } from './steel-maker-pergola';
import type { SteelBarKind, SteelPartName } from './steel-parts';
import { steelSectionName } from './steel-section-name';

/** A table as boxes in the world: each bar, each block, each foot on a roof and each panel, as the 3D has them. */

/** The small parts that a drawing shows: what stands on the floor, what holds a rail to a roof, and the rain. */
const SPOTS = [
  ...(['block', 'cap', 'mat', 'plate', 'hook', 'bracket', 'seam_clamp', 'roof_foot'] as const),
  ...([
    'flashing',
    'hanger',
    'line_anchor',
    'tray',
    'gutter',
    'downpipe',
    'edge_flashing',
  ] as const),
] as const satisfies readonly (SteelSpotKind & SteelPartName)[];
type SpotDrawn = (typeof SPOTS)[number];

/** What a box is of. */
export type SteelBoxOf = SteelBarKind | SpotDrawn;

/** Four corners round the under side of a box, then the four over them, each four from its start to its end and back. */
export type BoxCorners<T = V3> = readonly [T, T, T, T, T, T, T, T];

/** Every corner of a box somewhere else, in the same order. */
export function cornersTo<From, To>(
  [a, b, c, d, e, f, g, h]: BoxCorners<From>,
  to: (corner: From, under: boolean) => To,
): BoxCorners<To> {
  return [
    ...([to(a, true), to(b, true), to(c, true), to(d, true)] as const),
    ...([to(e, false), to(f, false), to(g, false), to(h, false)] as const),
  ];
}

/** The four round its under side; those of a panel are its back. */
export const underOf = <T>([a, b, c, d]: BoxCorners<T>): readonly [T, T, T, T] => [a, b, c, d];

/** The four round the end that a box starts from, and round the one that it runs to. */
export const endsOf = <T>([a, b, c, d, e, f, g, h]: BoxCorners<T>) =>
  [
    [a, d, e, h],
    [b, c, f, g],
  ] as const;

/** The sides of a box that a cut can run through: its under side, its upper one, and two between them. */
export const sidesOf = <T>([a, b, c, d, e, f, g, h]: BoxCorners<T>) =>
  [
    [a, b, c, d],
    [e, f, g, h],
    [a, b, f, e],
    [c, d, h, g],
  ] as const;

export interface SteelBox {
  readonly of: SteelBoxOf | 'panel';
  /** Its size as the trade writes it, or its three sides in millimetres; `null`: it has none of its own. */
  readonly size: string | readonly [long: number, wide: number, high: number] | null;
  /** How long it is, in metres: a bar as it was cut, a gutter, a downpipe or an edge flashing; 0 for the rest. */
  readonly long: number;
  readonly corners: BoxCorners;
}

/** A small part with no size of its own, and a bar with none. */
const SMALL_M = 0.05;
const THIN_M = 0.012;
/** A gutter or a downpipe, across. */
const PIPE_M = 0.1;

/** The three sides of a box: along it, across it and up it. */
type Sides = readonly [V3, V3, V3];

/** The corners of a box: from `at`, so far both ways along each of its sides, `down` and `up` along the last. */
function boxRound(
  at: V3,
  [along, across, up]: Sides,
  [long, wide, down, high]: readonly [number, number, number, number],
): BoxCorners {
  const corner = (l: number, w: number, by: number): V3 =>
    plus3(at, plus3(times3(along, l * long), plus3(times3(across, w * wide), times3(up, by))));
  const round = (by: number) =>
    [corner(-1, -1, by), corner(1, -1, by), corner(1, 1, by), corner(-1, 1, by)] as const;
  return [...round(-down), ...round(high)];
}

/** Below this two ways have no square between them. */
const PARALLEL = 1e-5;

/** The sides of a box that runs along `way`, its top looking `up` as near as that lets it. */
function sidesAlong(way: V3, up: V3): Sides {
  const along = unit3(way);
  const square = [up, UP, [1, 0, 0] as const]
    .map((each) => minus3(each, times3(along, dot3(each, along))))
    .find((each) => dot3(each, each) > PARALLEL);
  const top = unit3(square ?? up);
  return [along, cross3(top, along), top];
}

const NO_STEP: V3 = [0, 0, 0];

/** The bar `i` of the answer; `null` for a kind that a later release made. */
function barBox(made: SteelMade, i: number, step: V3): SteelBox | null {
  const { bars } = made;
  const of = barKindOf(bars.kind[i] as number);
  if (of === null) return null;
  const [from, to] = [pointOf(bars.from, i), pointOf(bars.to, i)];
  const size = sizeAt(made, barSizeKey(bars, i));
  const none = of === 'beam' ? BEAM_DRAWN_M : THIN_M;
  const [wide, high] = size === undefined ? [none, none] : [sizeB(size), sizeH(size)];
  const way = minus3(to, from);
  const middle = plus3(plus3(from, times3(way, 0.5)), step);
  const half = Math.sqrt(dot3(way, way)) / 2;
  const sides = sidesAlong(way, pointOf(bars.up, i));
  return {
    ...{ of, long: bars.long[i] as number },
    size: size === undefined ? null : steelSectionName(size),
    corners: boxRound(middle, sides, [half, wide / 2, high / 2, high / 2]),
  };
}

/** What the small part `i` of the answer is; `null` for a bolt, a clamp or a plate that joins two bars. */
export function spotDrawn({ spots }: Pick<SteelMade, 'spots'>, i: number): SpotDrawn | null {
  const kind = spotKindOf(spots.kind[i] as number);
  return SPOTS.find((drawn) => drawn === kind) ?? null;
}

/** The small part `i` of the answer; `null` for one that no drawing shows. */
function spotBox(made: SteelMade, i: number, step: V3): SteelBox | null {
  const { spots } = made;
  const of = spotDrawn(made, i);
  if (of === null) return null;
  const at = plus3(pointOf(spots.at, i), step);
  const sides = sidesAlong(pointOf(spots.along, i), pointOf(spots.up, i));
  const long = spots.long[i] as number;
  if (SPOT_LENGTHS.has(of)) {
    const half = PIPE_M / 2;
    return {
      ...{ of, size: null, long },
      corners: boxRound(at, sides, [long / 2, half, half, half]),
    };
  }
  const foot = footAt(made, spotFootKey(spots, i));
  if (foot === undefined) {
    const half = SMALL_M / 2;
    return {
      ...{ of, size: null, long: 0 },
      corners: boxRound(at, sides, [half, half, half, half]),
    };
  }
  const [sideMm, wideMm, highMm] = of === 'plate' ? foot.plateMm : foot.sizeMm;
  // A block that joined its neighbour's is as long as both.
  const longMm = of !== 'plate' && long > 0 ? Math.round(long * MM_PER_M) : sideMm;
  const [halfLong, halfWide, high] = [longMm / 2, wideMm / 2, highMm].map((mm) => mm / MM_PER_M);
  return {
    ...{ of, long: 0, size: [longMm, wideMm, highMm] },
    corners: boxRound(at, sides, [halfLong as number, halfWide as number, 0, high as number]),
  };
}

/** Every place from one to another, the last left out. */
export const placesIn = ([from, to]: readonly [number, number]): readonly number[] =>
  Array.from({ length: Math.max(0, to - from) }, (_, i) => from + i);

/** A leg stands on a block when its foot is this near over it. */
const ON_M = 0.01;

/** The blocks that joined a neighbour's and carry other tables too, by the tables that the maker does not list them with. */
export function blocksShared(made: SteelMade): ReadonlyMap<number, readonly number[]> {
  const { bars, spots } = made;
  const shared = new Map<number, number[]>();
  const blocks = placesIn([0, spots.count]).filter((i) => spotDrawn(made, i) === 'block');
  const joined = blocks.filter((i) => isJoined(made, i));
  if (joined.length === 0) return shared;
  for (const { index, bars: legs } of made.rows) {
    const own = blocks.filter((i) => spots.row[i] === index);
    // A foot on a block of its own table needs no other, even where two blocks lie in each other.
    const feet = placesIn(legs).flatMap((i) => {
      const of = barKindOf(bars.kind[i] as number);
      const foot = pointOf(bars.from, i);
      const stands = of === 'leg' || of === 'post';
      return stands && !own.some((block) => standsOver(made, block, foot)) ? [foot] : [];
    });
    const under = joined.filter(
      (i) => spots.row[i] !== index && feet.some((foot) => standsOver(made, i, foot)),
    );
    if (under.length > 0) shared.set(index, under);
  }
  return shared;
}

const sidesM = (made: SteelMade, i: number): readonly [long: number, wide: number] => {
  const [long, wide] = footAt(made, spotFootKey(made.spots, i))?.sizeMm ?? [0, 0];
  return [long / MM_PER_M, wide / MM_PER_M];
};

/** Whether a block is longer than one of its size. */
const isJoined = (made: SteelMade, i: number): boolean =>
  (made.spots.long[i] as number) > sidesM(made, i)[0] + ON_M;

/** Whether a foot stands on the block `i`, as both are seen from above. */
function standsOver(made: SteelMade, i: number, foot: V3): boolean {
  const { spots } = made;
  const [east, north] = minus3(foot, pointOf(spots.at, i));
  const [alongE, alongN] = pointOf(spots.along, i);
  return (
    Math.abs(east * alongE + north * alongN) <= (spots.long[i] as number) / 2 + ON_M &&
    Math.abs(north * alongE - east * alongN) <= sidesM(made, i)[1] / 2 + ON_M
  );
}

/** How far a table stands from where its steel was made: a drawing reads every design on one picture. */
export function stepOf(
  { madeAt }: Pick<SteelAsked, 'madeAt'>,
  row: TablePlaced['row'] | undefined,
): V3 {
  const from = row === undefined ? undefined : madeAt.get(row.id);
  if (row === undefined || from === undefined) return NO_STEP;
  return [row.at.east - from.east, row.at.north - from.north, 0];
}

/** The steel of one table of the maker's answer, with the blocks that it shares with others. */
export const steelBoxes = (
  made: SteelMade,
  { index, bars, spots }: Pick<SteelRowMade, 'index' | 'bars' | 'spots'>,
  shared: ReturnType<typeof blocksShared>,
  step: V3,
): readonly SteelBox[] => [
  ...[...placesIn(spots), ...(shared.get(index) ?? [])].flatMap(
    (i) => spotBox(made, i, step) ?? [],
  ),
  ...placesIn(bars).flatMap((i) => barBox(made, i, step) ?? []),
];

const CORNERS = 4;

/** The panels of one row, each from its back to its glass. */
export function panelBoxes(
  document: StudioDocument,
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  { roof, row }: Pick<TablePlaced, 'roof' | 'row'>,
): readonly SteelBox[] {
  const glass = (rowCornersUp(document, scene, roof, row) ?? []).map(
    ({ east, north, up }): V3 => [east, north, up],
  );
  return Array.from({ length: Math.floor(glass.length / CORNERS) }, (_, i): SteelBox => {
    const [a, b, c, d] = glass.slice(i * CORNERS, (i + 1) * CORNERS) as [V3, V3, V3, V3];
    const out = times3(unit3(cross3(minus3(d, a), minus3(b, a))), PANEL_THICK_M);
    // The 3D lifts a panel's glass straight up from its back.
    const down = times3(UP, PANEL_THICK_M);
    const corners: BoxCorners = [a, b, c, d, a, b, c, d];
    return {
      ...{ of: 'panel', size: null, long: 0 },
      corners: cornersTo(corners, (at, under) => {
        const back = minus3(at, down);
        return under ? back : plus3(back, out);
      }),
    };
  });
}
