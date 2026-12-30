import { tagsOf } from './drawing-loads-plan';
import type { DrawingMark, SheetMark, Spot } from './drawing-marks';
import { boxDrawn, linesDrawn, marksOf, shapesDrawn, wordsDrawn } from './drawing-pen';
import type { PlanAsk } from './drawing-plan';
import { behindWords, wordsPlaced } from './drawing-room';
import type { SettingPoint } from './drawing-setting-lists';
import { endSign } from './drawing-setting-posts';
import type { FieldSeen } from './drawing-setting-seen';
import { chainDrawn, leadersDrawn, lengthWays } from './drawing-sizes';
import { type Across, ringOn, startMark, type ViewPlace } from './drawing-view';
import type { DrawingWords } from './drawing-words';

/** What a setting-out plan has on the ground: the field, the tables and their posts, the points and their names. */

const LETTERS = 3.2;
const CORNER = 4;
const OFF = 3;
/** Letters whose middle is so far under their place. */
const MIDDLE = 0.36;

/** Where a point's name may stand: at its own side first, level or not, then over it, under it, and at the other side. */
function nameWays({ name, at, end }: SettingPoint, middle: Across, place: ViewPlace) {
  const [x, y] = place.spot(at);
  const right = end === null ? at.right > middle.right : end.last;
  const over = at.up > middle.up;
  const size = end === null ? CORNER : LETTERS;
  const says = (by: number, down: number) => {
    const from = by === 0 ? 'middle' : by > 0 ? 'start' : 'end';
    const words = wordsDrawn(name, [x + by * OFF, y + down * OFF + size * MIDDLE], size, {
      ...{ bold: true, from, ink: end === null ? 'size' : 'earth' },
    });
    return [...behindWords([words]), words];
  };
  const [side, other] = right ? [1, -1] : [-1, 1];
  // A corner's name stands outside the field.
  if (end === null) return [says(side, over ? -1 : 1)];
  const beside = [0, -1, 1].map((down) => says(side, down));
  return [...beside, says(0, -1.3), says(0, 1.3), says(other, 0)];
}

/** The names of the points beside them, clear of each other and of what stands there wherever one has room. */
export function pointNames(
  points: readonly SettingPoint[],
  { field }: Pick<FieldSeen, 'field'>,
  [place, stands]: readonly [ViewPlace, readonly DrawingMark[]],
): readonly DrawingMark[] {
  const taken = wordsPlaced();
  taken.keep(stands);
  taken.keep(pointSigns(points, place));
  const middle = {
    right: (field.right[0] + field.right[1]) / 2,
    up: (field.up[0] + field.up[1]) / 2,
  };
  return points.flatMap((point) => {
    const ways = nameWays(point, middle, place);
    return ways.find((way) => taken.take(way)) ?? ways[0] ?? [];
  });
}

/** Each point as its sign: a corner of the field red, the end of a row green. */
export const pointSigns = (
  points: readonly SettingPoint[],
  place: ViewPlace,
): readonly DrawingMark[] =>
  points.flatMap(({ at, end }) => (end === null ? startMark : endSign)(place.spot(at)));

/** The line round the field, from corner to corner. */
export function fieldLine({ field }: Pick<FieldSeen, 'field'>, place: ViewPlace): DrawingMark {
  const { right, up } = field;
  const spot = (i: 0 | 1, j: 0 | 1) => place.spot({ right: right[i], up: up[j] });
  return linesDrawn(
    'size',
    0.25,
    [[spot(0, 0), spot(1, 0), spot(1, 1), spot(0, 1), spot(0, 0)]],
    true,
  );
}

/** Rows nearer than this do not stand one behind the other; nearer than the other they are one line. */
const ROW_M = 1;
const SAME_M = 0.05;

/** The field with its corners, the ends of the rows, and how long and how far apart they are. */
export function pointsDrawn(
  points: readonly SettingPoint[],
  { field, rows }: FieldSeen,
  [place, stands]: readonly [ViewPlace, readonly DrawingMark[]],
  { length }: DrawingWords,
): readonly SheetMark[] {
  const spot = (right: number, up: number) => place.spot({ right, up });
  const [left, right] = field.right;
  const [low, high] = field.up;
  const aside = spot(left, low)[0] - 20;
  const over = spot(left, high)[1] - 7;
  const beside = spot(right, low)[0] + 18;
  const wide = lengthWays({
    ...{ from: [spot(left, high)[0], over], to: [spot(right, high)[0], over] },
    says: length(right - left),
  })[0];
  const deep = lengthWays({
    ...{ from: [aside, spot(left, low)[1]], to: [aside, spot(left, high)[1]] },
    says: length(high - low),
  })[0];
  const ends = rows.map(({ ends: [, to] }) => to).sort((a, b) => a.up - b.up);
  const levels = ends.filter((at, i) => i === 0 || at.up - (ends[i - 1] as Across).up > SAME_M);
  const even = levels.every((at, i) => i === 0 || at.up - (levels[i - 1] as Across).up > ROW_M);
  // Where rows stand at any height beside each other, the list of points says where each is.
  const between =
    even &&
    chainDrawn(
      levels.slice(1).map((to, i) => {
        const from = levels[i] as Across;
        return {
          ...{
            from: [beside, spot(0, from.up)[1]] as const,
            to: [beside, spot(0, to.up)[1]] as const,
          },
          says: length(to.up - from.up),
        };
      }),
    );
  return [
    ...marksOf('point', [fieldLine({ field }, place)]),
    ...marksOf('size', [
      leadersDrawn([
        ...[left, right].map(
          (at) => [spot(at, high), [spot(at, high)[0], over]] as readonly [Spot, Spot],
        ),
        ...[low, high].map(
          (at) => [spot(left, at), [aside, spot(left, at)[1]]] as readonly [Spot, Spot],
        ),
      ]),
      ...(wide ?? []),
      ...(deep ?? []),
      ...(between || []),
    ]),
    ...marksOf('point', pointSigns(points, place)),
    ...marksOf('name', pointNames(points, { field }, [place, stands])),
  ];
}

const POST_MM = 0.9;

/** The tables with their numbers, and a dot for each post; `stands`: what no name may stand on. */
export function tablesDrawn(
  { tables }: Pick<PlanAsk, 'tables'>,
  { posts }: Pick<FieldSeen, 'posts'>,
  place: ViewPlace,
): { readonly marks: readonly SheetMark[]; readonly stands: readonly DrawingMark[] } {
  const dots = posts.map((at) => {
    const [x, y] = place.put(at);
    const box = { x: x - POST_MM / 2, y: y - POST_MM / 2, w: POST_MM, h: POST_MM };
    return boxDrawn({ ink: 'ink', fill: 'ink', wide: 0 }, box);
  });
  const { tags } = tagsOf(tables, dots, place);
  const panels = shapesDrawn(
    { ink: 'panel', fill: 'glass', wide: 0.2 },
    tables.map(({ ring }) => ringOn(place, ring)),
  );
  return {
    marks: [...marksOf('panel', [panels]), ...marksOf('leg', dots), ...marksOf('number', tags)],
    stands: [...dots, ...tags],
  };
}
