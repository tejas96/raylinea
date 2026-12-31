import type { StudioDocument } from './document';
import { wordsWide } from './drawing-letters';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import { seenOrder } from './drawing-order';
import { boxDrawn, linesDrawn, marksOf, roundDrawn, shapesDrawn, wordsAmid } from './drawing-pen';
import type { TablePlaced } from './drawing-placed';
import { behindWords, roomOf } from './drawing-room';
import { stoodOf } from './drawing-standing';
import type { LegendRow } from './drawing-tables';
import { thingsDrawn } from './drawing-things';
import {
  type Across,
  acrossOf,
  type Extent,
  extentOf,
  longOf,
  offSquare,
  ringOn,
  type ViewPlace,
  waysOn,
} from './drawing-view';
import type { GroundPoint } from './ground';
import { roofKindOf } from './roof-kind';
import type { RoofFacts } from './roof-levels';
import { parapetInsidesOf } from './roof-parapet-inside';
import type { RoofScene } from './roof-scene';

/** The design from above, as its plans draw it: the roofs, what stands on them, and the tables. */

const ROOF_WIDE = 0.55;
const FINE = 0.18;
const HOLE_WIDE = 0.25;
const PANEL_WIDE = 0.2;
const GUARD_WIDE = 0.5;

/**
 * The way that looks up a sheet: along the most panels, so the tables stand square on the paper, and within
 * half a quarter of north; along the longest side of a roof where no table stands.
 */
export function upOf(document: StudioDocument, tables: readonly TablePlaced[]): number {
  const votes = new Map<number, number>();
  const vote = (deg: number, weight: number) => {
    const way = Math.round(offSquare(deg) * 10) / 10;
    votes.set(way, (votes.get(way) ?? 0) + weight);
  };
  for (const { row, panels } of tables) vote(row.turnDeg, panels.length);
  if (votes.size === 0) {
    for (const { corners } of document.roofs)
      corners.forEach((from, i) => {
        const to = corners[(i + 1) % corners.length] as GroundPoint;
        const [east, north] = [to.east - from.east, to.north - from.north];
        vote((Math.atan2(east, north) * 180) / Math.PI, Math.hypot(east, north));
      });
  }
  let best = { way: 0, weight: 0 };
  for (const [way, weight] of votes) if (weight > best.weight) best = { way, weight };
  return best.way;
}

/** How far some roofs reach, right and up on a sheet. */
export const planExtent = (
  { roofs }: Pick<StudioDocument, 'roofs'>,
  shown: readonly number[],
  upDeg: number,
): Extent => extentOf(shown.flatMap((i) => roofs[i]?.corners ?? []).map(acrossOf(upDeg)));

/** How long they are, right and up, as a tape along them reads. */
export const planLong = (
  { roofs }: Pick<StudioDocument, 'roofs'>,
  shown: readonly number[],
  upDeg: number,
): Across =>
  longOf(shown.flatMap((i) => (roofs[i] ? [roofs[i].corners.map(acrossOf(upDeg))] : [])));

export interface PlanAsk {
  readonly document: StudioDocument;
  readonly facts: RoofFacts;
  readonly scene: RoofScene;
  readonly tables: readonly TablePlaced[];
}

/** A roof's outline, the inside of its walls, and the lines where its sides meet. */
function roofDrawn(
  { document, scene }: PlanAsk,
  index: number,
  insides: Insides,
  put: ViewPlace,
): readonly SheetMark[] {
  const roof = document.roofs[index];
  if (roof === undefined) return [];
  const ring = ringOn(put, roof.corners);
  if (roofKindOf(roof) === 'hole') {
    const [a, b, c, d] = ring;
    const cross = [a, c, b, d].every((at) => at !== undefined)
      ? [[a, c] as Spot[], [b, d] as Spot[]]
      : [];
    // The wall round a hole stands on the roof beside it.
    const rims = scene.prisms.filter(({ part, roof: at }) => part === 'parapet' && at === index);
    return [
      ...marksOf(
        'wall',
        shapesOr(
          { ink: 'soft', fill: 'floor', wide: FINE },
          rims.map(({ outer }) => ringOn(put, outer)),
        ),
      ),
      ...marksOf('hole', [
        shapesDrawn({ ink: 'soft', fill: 'paper', wide: HOLE_WIDE }, [ring]),
        linesDrawn('soft', FINE, cross),
      ]),
    ];
  }
  const folds = scene.faces
    .filter((face) => face.roof === index)
    .flatMap(({ corners, edges }) =>
      corners.flatMap((from, i) => {
        const to = corners[(i + 1) % corners.length];
        return to === undefined || edges[i] === 'eave' ? [] : [[from, to]];
      }),
    );
  return [
    ...marksOf('roof', [shapesDrawn({ ink: 'ink', fill: 'floor', wide: ROOF_WIDE }, [ring])]),
    ...marksOf('fold', folds.length === 0 ? [] : [linesDrawn('soft', FINE, waysOn(put, folds))]),
    ...marksOf(
      'wall',
      insides[index] === undefined ? [] : [linesDrawn('soft', FINE, waysOn(put, insides[index]))],
    ),
  ];
}
type Insides = Readonly<Record<number, readonly (readonly GroundPoint[])[]>>;

/** Shapes of one look as one mark; none where there are none. */
const shapesOr = (
  look: Parameters<typeof shapesDrawn>[0],
  rings: readonly (readonly Spot[])[],
): readonly DrawingMark[] => (rings.length === 0 ? [] : [shapesDrawn(look, rings)]);

type Walks = NonNullable<StudioDocument['steel']>['walks'];

/** What keeps a person safe on some roofs: the walkways, and the rails and the lifelines. */
export function guardsOn(
  { roofs, steel, panels }: StudioDocument,
  shown: readonly number[],
): {
  readonly walks: Walks;
  readonly lines: NonNullable<StudioDocument['panels']>['safety']['lines'];
  readonly many: number;
} {
  const ids = new Set(shown.map((i) => roofs[i]?.id));
  const walks = (steel?.walks ?? []).filter(({ on }) => ids.has(on));
  const lines = (panels?.safety.lines ?? []).filter(({ on }) => ids.has(on));
  return { walks, lines, many: walks.length + lines.length };
}

/** What a legend says of them. */
export const guardRow = (says: string): LegendRow => ({
  says,
  drawn: (room) => [boxDrawn({ ink: 'guard', wide: 0.3 }, room)],
});

/** Where walkways run, their whole width. */
function walkBands(walks: Walks): readonly (readonly GroundPoint[])[] {
  return walks.flatMap(({ line, widthM }) =>
    line.slice(1).flatMap((to, i) => {
      const from = line[i];
      if (from === undefined) return [];
      const long = Math.hypot(to.east - from.east, to.north - from.north);
      if (long === 0) return [];
      const half = widthM.metres / 2 / long;
      const [e, n] = [-(to.north - from.north) * half, (to.east - from.east) * half];
      const beside = ({ east, north }: GroundPoint, by: number): GroundPoint => ({
        east: east + e * by,
        north: north + n * by,
      });
      return [[beside(from, 1), beside(to, 1), beside(to, -1), beside(from, -1)]];
    }),
  );
}

/** The roofs with all that stands on them. */
export function planDrawn(
  ask: PlanAsk,
  roofs: readonly number[],
  put: ViewPlace,
  over: readonly SheetMark[] = [],
): readonly SheetMark[] {
  const { document, facts, scene, tables } = ask;
  const insides: Record<number, (readonly GroundPoint[])[]> = {};
  for (const { from, to, owner } of parapetInsidesOf(document, facts)) {
    if (owner.kind !== 'roof') continue;
    insides[owner.roof] = [...(insides[owner.roof] ?? []), [from, to]];
  }
  const shown = new Set(roofs);
  const ids = new Set(roofs.flatMap((i) => document.roofs[i]?.id ?? []));
  const quads = tables.filter(({ roof }) => shown.has(roof)).flatMap(({ panels }) => panels);
  const { walks, lines } = guardsOn(document, roofs);
  const rings = (grounds: readonly (readonly GroundPoint[])[]) =>
    grounds.map((ground) => ringOn(put, ground));
  return [
    ...seenOrder(document, scene, roofs).flatMap((i) => roofDrawn(ask, i, insides, put)),
    ...over,
    ...thingsDrawn(
      rings(
        stoodOf(document).flatMap(({ on, ring }) => (on !== null && ids.has(on) ? [ring] : [])),
      ),
    ),
    ...marksOf(
      'walkway',
      shapesOr({ ink: 'guard', fill: 'paper', wide: FINE }, rings(walkBands(walks))),
    ),
    ...marksOf('panel', shapesOr({ ink: 'panel', fill: 'glass', wide: PANEL_WIDE }, rings(quads))),
    ...marksOf(
      'rail',
      lines.length === 0
        ? []
        : [linesDrawn('guard', GUARD_WIDE, rings(lines.map(({ from, to }) => [from, to])), true)],
    ),
  ];
}

export const TAG = 3.4;
const LEAST = 1.7;

/** The middle of a table on the sheet, moved so far along its longest side: 1 is the whole of it. */
function alongTable(ring: readonly Spot[], along: number): Spot {
  const { x, y, w, h } = roomOf(ring);
  const sides = ring.map(([ax, ay], i): Spot => {
    const [bx, by] = ring[(i + 1) % ring.length] ?? [ax, ay];
    return [bx - ax, by - ay];
  });
  const [long = [0, 0]] = sides.sort((a, b) => Math.hypot(...b) - Math.hypot(...a));
  return [x + w / 2 + long[0] * along, y + h / 2 + long[1] * along];
}

/**
 * A table's number in its middle, or so far `along` it, in letters no larger than `most`: in a ring where
 * one fits, and `null` where no letter does.
 */
export function tableTag(
  { number, ring }: TablePlaced,
  put: Pick<ViewPlace, 'put'>,
  along = 0,
  most = TAG,
): readonly DrawingMark[] | null {
  const on = ringOn(put, ring);
  const { w, h } = roomOf(on);
  const says = String(number);
  const amid = alongTable(on, along);
  const ringed = Math.max(2.8, wordsWide(says, most) / 2 + 1);
  if (Math.min(w, h) >= ringed * 2 + 0.6)
    return [
      roundDrawn({ ink: 'panel', fill: 'paper', wide: 0.3 }, amid, ringed),
      wordsAmid(says, amid, most, { bold: true }),
    ];
  const size = Math.min(most, h * 0.8, (w / wordsWide(says, 1)) * 0.9);
  if (size < LEAST) return null;
  const said = [wordsAmid(says, amid, size, { bold: true })];
  return [...behindWords(said), ...said];
}

/** Numbers one after the other as one: `1–5, 9`. */
export function numbersSaid(numbers: readonly number[]): string {
  const runs: [number, number][] = [];
  for (const number of [...new Set(numbers)].sort((a, b) => a - b)) {
    const last = runs.at(-1);
    if (last?.[1] === number - 1) last[1] = number;
    else runs.push([number, number]);
  }
  return runs.map(([a, b]) => (a === b ? String(a) : `${a}–${b}`)).join(', ');
}

/** The least room up the sheet for a line's numbers. */
const LINE_ROOM = 1.12;
/** The most room beside the plan for them. */
const ASIDE_MOST = 26;

/**
 * Where tables are too small for a number in each, the numbers of each line of them stand once, at the left of
 * the plan; of lines too near each other for that, every second, third or so. A line with more numbers than have
 * room says its first and its last.
 */
export function linesNumbered(
  tables: readonly TablePlaced[],
  put: ViewPlace,
  leftMm: number,
): { readonly marks: readonly DrawingMark[]; readonly wide: number } {
  const lines = new Map<number, number[]>();
  for (const { number, ring } of tables) {
    const { y, h } = roomOf(ringOn(put, ring));
    const at = Math.round((y + h / 2) * 5) / 5;
    lines.set(at, [...(lines.get(at) ?? []), number]);
  }
  const sorted = [...lines].sort(([a], [b]) => a - b);
  const steps = sorted.slice(1).map(([y], i) => y - (sorted[i]?.[0] ?? y));
  const pitch = steps.sort((a, b) => a - b)[Math.floor(steps.length / 2)] ?? TAG;
  const size = Math.min(TAG, Math.max(LEAST, pitch / LINE_ROOM));
  let last = Number.NEGATIVE_INFINITY;
  let wide = 0;
  const marks = sorted.flatMap(([y, numbers]) => {
    if (y - last < size) return [];
    last = y;
    const all = numbersSaid(numbers);
    const ends = `${Math.min(...numbers)} … ${Math.max(...numbers)}`;
    const says = wordsWide(all, size) > ASIDE_MOST ? ends : all;
    wide = Math.max(wide, wordsWide(says, size));
    return [wordsAmid(says, [leftMm, y], size, { from: 'end' })];
  });
  return { marks, wide };
}
