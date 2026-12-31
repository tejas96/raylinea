import { MM_PER_M } from '../format/measurement';
import {
  type Bench,
  barDrawn,
  barSeen,
  benchIn,
  boltDrawn,
  boltEndDrawn,
  boxOf,
  holeDrawn,
  onBench,
  partDrawn,
  placeSaid,
  plateDrawn,
  reachOf,
  type SteelSpot,
  seenAt,
  sizeDrawn,
} from './drawing-joints-bench';
import type { JointSeen } from './drawing-joints-kinds';
import { isBrace, type JointBar } from './drawing-joints-near';
import {
  type JointAsk,
  lookOfBar,
  mainRoom,
  PAST,
  PIECE,
  sideRoom,
  viewNamed,
  wideRoom,
} from './drawing-joints-room';
import type { DrawingMark } from './drawing-marks';
import { holeMmOf, plyOf } from './steel-bolt-fit';
import type { SteelHole } from './steel-holes';
import {
  placeKeyOf,
  placesIn,
  plus3,
  pointOf,
  type SteelMade,
  spotCodeOf,
  times3,
} from './steel-maker';
import { CLEAT_M } from './steel-maker-joins';
import { angleGaugeMm } from './steel-maker-joint-parts';

/** The pictures of the joints over the legs: a leg's top with its cleat plate, two bars that cross, and a brace. */

const BOLT = spotCodeOf('bolt');

/** The numbers of the holes of a plate, each from its top edge, at the side that its hole is nearer to. */
function placesDrawn(
  bench: Bench,
  holes: readonly SteelHole[],
  [wide, high]: SteelSpot,
  turn: 1 | -1,
) {
  return ([-1, 1] as const).flatMap((side) => {
    const own = holes
      .filter(({ acrossMm }) => (acrossMm * turn > 0 ? 1 : -1) === side)
      .sort((a, b) => a.atMm - b.atMm);
    let last = Number.NEGATIVE_INFINITY;
    return [...new Set(own.map(({ atMm }) => atMm))].map((atMm) => {
      const [x, y] = onBench(bench, [(side * wide) / 2, atMm - high / 2]);
      last = Math.max(y, last + 3.2);
      return placeSaid(`${atMm}`, [x + side * 1.4, last], side === 1 ? 'start' : 'end');
    });
  });
}

export function legTopArt({
  made,
  joint,
  words,
  room,
}: JointAsk<'leg_top'>): readonly DrawingMark[] {
  const { plate, leg, on, view, spot, inLeg } = joint;
  const [wide, high] = plate.mm;
  const { spots } = made;
  const place = placeKeyOf(spots, spot);
  const bolts = spotsNear(made, joint).flatMap((i): readonly SteelSpot[] =>
    spots.kind[i] === BOLT && placeKeyOf(spots, i) === place
      ? [seenAt(view, pointOf(spots.at, i))]
      : [],
  );
  const half = Math.max(wide / 2 + PAST, high / 2);
  const main = benchIn(reachOf(half, high / 2 + PAST * 0.7), mainRoom(room));
  const face = benchIn(reachOf(wide / 2, high / 2), sideRoom(room));
  // The holes are told from one side of the plate, and it is looked at from the other or the same.
  const lies = bolts.find(([x]) => Math.abs(x) > 1);
  const told = plate.holes.find(
    ({ atMm, acrossMm }) =>
      lies !== undefined &&
      Math.abs(Math.abs(acrossMm) - Math.abs(lies[0])) < 1 &&
      Math.abs(atMm - high / 2 - lies[1]) < 1,
  );
  const turn = lies !== undefined && told !== undefined && told.acrossMm * lies[0] < 0 ? -1 : 1;
  const across = [...new Set(plate.holes.map(({ acrossMm }) => Math.abs(acrossMm)))]
    .filter((mm) => mm > 0)
    .sort((a, b) => a - b);
  const holes = plate.holes.map((hole): SteelHole => ({ ...hole, side: 'face' }));
  return [
    ...barDrawn(main, lookOfBar(leg), barSeen(made, view, leg)),
    ...on.flatMap((bar) => barDrawn(main, lookOfBar(bar), barSeen(made, view, bar))),
    ...plateDrawn(main, [wide, high]),
    ...bolts.flatMap((at) => boltEndDrawn(main, at, inLeg.bolt.d)),
    ...plateDrawn(face, [wide, high]),
    ...holes.map(({ atMm, acrossMm, mm }) =>
      holeDrawn(face, [acrossMm * turn, atMm - high / 2], mm),
    ),
    ...placesDrawn(face, holes, [wide, high], turn),
    viewNamed(face, words.view.cleatPlate, 6 * across.length + 4),
    ...across.flatMap((mm, lane) =>
      sizeDrawn(
        face,
        [
          [-mm, -high / 2],
          [mm, -high / 2],
        ],
        'over',
        { lane: lane - 0.4 },
      ),
    ),
    ...sizeDrawn(
      face,
      [
        [-wide / 2, high / 2],
        [wide / 2, high / 2],
      ],
      'under',
    ),
    ...sizeDrawn(
      face,
      [
        [wide / 2, -high / 2],
        [wide / 2, high / 2],
      ],
      'right',
      { lane: 0.7 },
    ),
  ];
}

/** The small parts of the table that a joint is in. */
const spotsNear = (made: SteelMade, { spot }: Pick<JointSeen, 'spot'>): readonly number[] => {
  const row = made.rows.find(({ spots: [from, to] }) => spot >= from && spot < to);
  return row === undefined ? [] : placesIn(row.spots);
};

export function cleatArt({ made, joint, words, room }: JointAsk<'cleat'>): readonly DrawingMark[] {
  const { angle, bolts, brace, under, held, spot, view } = joint;
  const leg = Math.min(angle.h, angle.b);
  const [gauge, middle] = [angleGaugeMm(angle), (held.size?.h ?? 0) / 2];
  const { at, along, up } = made.spots;
  const [from, way, top] = [pointOf(at, spot), pointOf(along, spot), pointOf(up, spot)];
  /** A place of the cleat: so far from its heel along its lying leg and up its standing one. */
  const own = (x: number, y: number): SteelSpot => {
    const off = plus3(times3(way, x / MM_PER_M), times3(top, y / MM_PER_M));
    return seenAt(view, plus3(from, off));
  };
  const { t } = angle;
  const ring = [own(0, 0), own(leg, 0), own(leg, t), own(t, t), own(t, leg), own(0, leg)];
  const reach = (held.size?.h ?? 40) + 25;
  const main = benchIn(reachOf(reach, reach), mainRoom(room));
  const byMaker = angle.mat === 'aluminium';
  const bars = [under, held].flatMap((bar) =>
    barDrawn(main, lookOfBar(bar), barSeen(made, view, bar)),
  );
  if (byMaker) return bars;
  /** The bolt through one of the two bars: where its nut stands is past the cleat and that bar. */
  const boltIn = (bar: JointBar, place: (along: number) => SteelSpot, deep: number) => {
    const { d, long } = (brace !== null && isBrace(bar) ? brace : bolts).bolt;
    const nutAt = t + 1 + (bar.size === undefined ? 0 : plyOf(bar.size, deep).mm);
    return boltDrawn(main, place(t + 1), place(t + 1 - long), { d, nutAt });
  };
  const half = (CLEAT_M * MM_PER_M) / 2;
  const flat = benchIn(reachOf(leg, half), sideRoom(room));
  const hole = holeMmOf(bolts.bolt);
  return [
    ...bars,
    ...partDrawn(main, PIECE, [ring]),
    ...boltIn(under, (along) => own(gauge, along), under.size?.h ?? 0),
    ...boltIn(held, (along) => own(along, middle), held.size?.b ?? 0),
    ...plateDrawn(flat, [leg * 2, half * 2]),
    ...partDrawn(flat, PIECE, [boxOf([-t, -half], [t, half])]),
    holeDrawn(flat, [-middle, 0], hole),
    holeDrawn(flat, [gauge, 0], hole),
    viewNamed(flat, words.view.angle, 3),
    ...sizeDrawn(
      flat,
      [
        [-middle, half],
        [0, half],
      ],
      'under',
    ),
    ...sizeDrawn(
      flat,
      [
        [0, half],
        [gauge, half],
      ],
      'under',
      { lane: 1 },
    ),
    ...sizeDrawn(
      flat,
      [
        [leg, -half],
        [leg, half],
      ],
      'right',
    ),
  ];
}

/** How far a leg and its brace are drawn round their bolt. */
const BRACE_REACH = 130;

export function braceArt({ made, joint, room }: JointAsk<'brace'>): readonly DrawingMark[] {
  const { leg, brace, bolts, view } = joint;
  const bench = benchIn(reachOf(BRACE_REACH * 1.5, BRACE_REACH), wideRoom(room, 2));
  return [
    ...barDrawn(bench, lookOfBar(leg), barSeen(made, view, leg)),
    ...barDrawn(bench, lookOfBar(brace), barSeen(made, view, brace)),
    ...boltEndDrawn(bench, [0, 0], bolts.bolt.d),
  ];
}
