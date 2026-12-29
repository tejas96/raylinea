import { MM_PER_M } from '../format/measurement';
import type { EquipmentWords, StandsBefore } from './drawing-build-words';
import { lineIn } from './drawing-cut';
import { wordsWide } from './drawing-letters';
import type { DrawingInk, DrawingMark, SheetMark, Spot } from './drawing-marks';
import { boxDrawn, linesDrawn, marksOf, type Room, shapesDrawn, wordsDrawn } from './drawing-pen';
import { behindWords, wordsPlaced } from './drawing-room';
import { chainDrawn, type Length, leadersDrawn, lengthWays } from './drawing-sizes';
import { namesBeside, nameWithin, tagsOf } from './drawing-wall-names';
import type { WallBox, WallCableKind, WallSeen } from './drawing-walls';
import type { DrawingWords } from './drawing-words';

/** One wall with its boxes, from before it: each in its true size, how high it hangs, and how far from the next. */

const HEAD_H = 15;
/** Beside the wall, for the heights of the first box. */
const LEFT = 16;
const RIGHT = 3;
/** Under the floor, for the lengths. */
const FOOT_H = 24;
/** Wall shown over the highest box, and the least of it over the floor. */
const OVER_M = 0.6;
const LEAST_M = 2;
/** The ground reaches past the wall. */
const PAST = 3;

export const CABLE_INKS: Readonly<Record<WallCableKind, DrawingInk>> = {
  dc: 'sun',
  ac: 'act',
  earth: 'earth',
};
const CABLE_WIDE = 0.35;

/** How far up a wall is shown. */
function shownM({ boxes, highM }: WallSeen): number {
  const top = Math.max(...boxes.map(({ upM, box }) => upM + box.size.highM));
  return Math.max(top + 0.1, Math.min(Math.max(top + OVER_M, LEAST_M), highM));
}

/** How far the floor goes down from its height below the first box. */
const underM = ({ floorLine }: WallSeen): number =>
  Math.max(0, ...floorLine.map(([, upM]) => -upM));

/** What a view takes of the sheet at a scale. */
export function wallRoom(wall: WallSeen, scale: number): Pick<Room, 'w' | 'h'> {
  const k = MM_PER_M / scale;
  return {
    w: LEFT + (wall.to - wall.from) * k + RIGHT,
    h: HEAD_H + (shownM(wall) + underM(wall)) * k + FOOT_H,
  };
}

/** A place of the wall on the paper. */
type Put = (right: number, up: number) => Spot;

/** How high the first box hangs: its under side and its top, from the floor. */
function heightsDrawn(
  { box, lowM, middleM }: WallBox,
  { from }: WallSeen,
  put: Put,
  { length }: DrawingWords,
): readonly DrawingMark[] {
  const [edge, floor] = put(from, 0);
  const topM = lowM + box.size.highM;
  const left = middleM - box.size.wideM / 2;
  const at = (upM: number, x: number): Length => ({
    ...{ from: [x, floor], to: [x, put(0, upM)[1]], says: length(upM) },
  });
  return [
    leadersDrawn(
      [[lowM, 5] as const, [topM, 11] as const].map(([upM, out]) => [
        put(left, upM),
        [edge - out, put(0, upM)[1]],
      ]),
    ),
    ...(lengthWays(at(lowM, edge - 5))[0] ?? []),
    ...(lengthWays(at(topM, edge - 11))[0] ?? []),
  ];
}

/** Two middles nearer than this are one over the other. */
const SAME_M = 0.01;

/** From middle to middle, from the end of the wall where that is on the sheet, and the whole. */
function chainsOf(wall: WallSeen, put: Put, { length }: DrawingWords): readonly DrawingMark[] {
  const { boxes, from, to, longM } = wall;
  const middles: number[] = [];
  for (const { middleM } of boxes)
    if (middleM - (middles.at(-1) ?? Number.NEGATIVE_INFINITY) > SAME_M) middles.push(middleM);
  const [first = 0, last = 0] = [middles[0], middles.at(-1)];
  const stops = [
    ...(from <= SAME_M ? [0] : []),
    ...middles,
    ...(from > SAME_M && to >= longM - SAME_M ? [longM] : []),
  ];
  const [, floor] = put(0, -underM(wall));
  const lineAt = (down: number) => (a: number, b: number) => ({
    ...{ from: [put(a, 0)[0], floor + down] as const, to: [put(b, 0)[0], floor + down] as const },
    says: length(b - a),
  });
  const each = stops.slice(1).map((stop, i) => lineAt(7)(stops[i] ?? 0, stop));
  const whole = middles.length > 2 ? lineAt(19)(first, last) : null;
  const down = (metres: number, by: number): readonly [Spot, Spot] => {
    const [x] = put(metres, 0);
    return [
      [x, floor + 0.6],
      [x, floor + by],
    ];
  };
  if (stops.length < 2) return [];
  return [
    leadersDrawn([
      ...stops.map((stop) => down(stop, 7)),
      ...(whole === null ? [] : [down(first, 19), down(last, 19)]),
    ]),
    ...(chainDrawn(each) ?? each.flatMap((one) => lengthWays(one)[0] ?? [])),
    ...(whole === null ? [] : (lengthWays(whole)[0] ?? [])),
  ];
}

/** Cables of two kinds that hang in one lane are drawn side by side, so far to the right and up. */
const LANES: Readonly<Record<WallCableKind, number>> = { dc: -0.9, ac: 0, earth: 0.9 };

/** The cables on what is shown of the wall, two that lie on each other as one line. */
function cablesOn(wall: WallSeen, highM: number, put: Put) {
  const { cables, from, to } = wall;
  const [left, top] = put(from, highM);
  const [right, low] = put(to, -underM(wall));
  const window: Room = { x: left, y: top, w: right - left, h: low - top };
  const seen = new Set<string>();
  return cables.flatMap(({ kind, mark, lines }) => {
    const aside = LANES[kind];
    const cut = lines
      .flatMap((line) =>
        lineIn(
          line.map(([at, up]) => put(at, up)),
          window,
        ),
      )
      .map((line) =>
        line.map(
          ([x, y]): Spot => [
            Math.min(right, Math.max(left, x + aside)),
            Math.max(top, Math.min(y, low - 0.5) - aside),
          ],
        ),
      );
    const own = cut.filter((line) => {
      const key = `${kind} ${line.flat().map(Math.round).join(' ')}`;
      return !seen.has(key) && seen.add(key);
    });
    return cut.length === 0 ? [] : [{ kind, mark, lines: cut, own }];
  });
}

/** The words over a wall, and where its ends lie that the sheet does not show. */
function headDrawn(
  { lookDeg, inside, boxes, from, to, longM }: WallSeen,
  { letter, on, x, y }: WallNamed & Pick<Room, 'x' | 'y'>,
  { equipment, lengthUnit }: { equipment: EquipmentWords } & Pick<DrawingWords, 'lengthUnit'>,
): readonly DrawingMark[] {
  const under = [equipment.before((lookDeg + 90) % 360, on)];
  const [first] = boxes;
  const last = boxes.at(-1) ?? first;
  if (from > SAME_M && to < longM - SAME_M) {
    const left = first.middleM <= longM - last.middleM;
    const [box, metres] = left ? [first, first.middleM] : [last, longM - last.middleM];
    under.push(equipment.fromEnd(left ? 'left' : 'right', box.box.says, lengthUnit(metres)));
  }
  return [
    wordsDrawn(equipment.look(letter, lookDeg, inside), [x, y + 5], 4.4, { bold: true }),
    wordsDrawn(under.join(' '), [x, y + 10.4], 3.4, { ink: 'soft' }),
  ];
}

export interface WallNamed {
  readonly letter: string;
  readonly on: StandsBefore;
}

/** How wide the words over a wall stand. */
export const wallHeadWide = (
  wall: WallSeen,
  named: WallNamed,
  words: Parameters<typeof headDrawn>[2],
): number =>
  Math.max(
    ...headDrawn(wall, { ...named, x: 0, y: 0 }, words).map((mark) =>
      mark.is === 'words' ? wordsWide(mark.text, mark.size) : 0,
    ),
  );

/** A wall in its room of the sheet, at a scale. */
export function wallDrawn(
  wall: WallSeen,
  named: WallNamed & Pick<Room, 'x' | 'y'> & { readonly scale: number },
  words: DrawingWords,
): readonly SheetMark[] {
  const k = MM_PER_M / named.scale;
  const highM = shownM(wall);
  const floor = named.y + HEAD_H + highM * k;
  const put: Put = (right, up) => [named.x + LEFT + (right - wall.from) * k, floor - up * k];
  const [left, top] = put(wall.from, highM);
  const right = put(wall.to, 0)[0];
  const face: Room = { x: left, y: top, w: right - left, h: floor + underM(wall) * k - top };
  const ground = wall.floorLine.map(([at, up]) => put(at, up));
  const [groundLeft = [left, floor], groundRight = [right, floor]] = [ground[0], ground.at(-1)];
  const taken = wordsPlaced();
  const boxes = wall.boxes.map(({ box, middleM, upM }) => {
    const { wideM, highM: high } = box.size;
    const [x, y] = put(middleM - wideM / 2, upM + high);
    const room: Room = { x, y, w: wideM * k, h: high * k };
    return {
      says: box.says,
      room,
      mark: boxDrawn({ ink: 'ink', fill: 'paper', wide: 0.45 }, room),
    };
  });
  const sizes = [...heightsDrawn(wall.boxes[0], wall, put, words), ...chainsOf(wall, put, words)];
  taken.keep(sizes);
  // A name in its own box is in nobody's way; one beside it keeps off all boxes.
  taken.keep(boxes.map(({ mark }) => mark));
  const names = boxes.flatMap(({ says, room }) => {
    const within = nameWithin(says, room);
    if (within !== null) return within;
    const ways = namesBeside(says, room);
    const way = ways.find((each) => taken.take(each)) ?? ways[0] ?? [];
    return [...behindWords(way), ...way];
  });
  const cables = cablesOn(wall, highM, put);
  const tags = tagsOf(cables, face, taken);
  const edge = (
    wall.highM <= highM + SAME_M ? [[put(wall.from, highM), put(wall.to, highM)]] : []
  ) as Spot[][];
  const ends = [
    ...(wall.from <= SAME_M ? [[groundLeft, put(0, highM)]] : []),
    ...(wall.to >= wall.longM - SAME_M ? [[groundRight, put(wall.longM, highM)]] : []),
  ] as Spot[][];
  return [
    ...marksOf(
      'title',
      headDrawn(wall, named, {
        equipment: words.electric.build.equipment,
        lengthUnit: words.lengthUnit,
      }),
    ),
    ...marksOf('wall', [
      shapesDrawn({ ink: 'floor', fill: 'floor', wide: 0 }, [
        [[left, top], [right, top], ...[...ground].reverse()],
      ]),
      ...(edge.length + ends.length === 0 ? [] : [linesDrawn('ink', 0.35, [...edge, ...ends])]),
      linesDrawn('ink', 0.7, [
        [[left - PAST, groundLeft[1]], ...ground, [right + PAST, groundRight[1]]],
      ]),
    ]),
    ...cables.flatMap(({ kind, own }) =>
      own.length === 0
        ? []
        : marksOf(kind === 'earth' ? 'earth' : 'cable', [
            linesDrawn(CABLE_INKS[kind], CABLE_WIDE, own),
          ]),
    ),
    ...marksOf('size', sizes),
    ...marksOf(
      'equipment',
      boxes.map(({ mark }) => mark),
    ),
    ...marksOf('name', [...tags, ...names]),
  ];
}
