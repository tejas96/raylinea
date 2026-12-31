import {
  type Bench,
  barDrawn,
  barSeen,
  benchIn,
  boltDrawn,
  boxOf,
  holeDrawn,
  namedOn,
  onBench,
  partDrawn,
  plateDrawn,
  reachOf,
  type SteelSpot,
  sizeDrawn,
} from './drawing-joints-bench';
import {
  CONCRETE,
  type JointAsk,
  lookOfBar,
  mainRoom,
  PAST,
  PIECE,
  PLATE,
  sideRoom,
  viewNamed,
} from './drawing-joints-room';
import type { DrawingMark } from './drawing-marks';
import { CAST_FEET } from './steel-list-feet';
import { cross3, UP } from './steel-maker';

/** The picture of a leg on its foot: with its block or its slab from the side, and its plate from the top. */

/** A leg on its foot is drawn to this height. */
const LEG_UP = 150;
/** Of a slab, so much is drawn under its anchors. */
const SLAB_PAST = 35;
/** How far a J-bolt turns in at its foot. */
const HOOK = 45;

function anchorsDrawn(
  bench: Bench,
  { foot, bolts, holes }: JointAsk<'foot'>['joint'],
): readonly DrawingMark[] {
  const { d, long, washer } = bolts.bolt;
  const [half, thick] = [foot.plateMm[0] / 2, foot.plateMm[2] + (washer?.mm[1] ?? 0)];
  const top = -thick - d * 1.6;
  const places = [...new Set(holes.map(({ atMm }) => Math.round(atMm - half)))];
  return places.flatMap((x) => {
    const [low, way] = [top + long, x < 0 ? 1 : -1];
    const hook = CAST_FEET.includes(foot.kind)
      ? partDrawn(bench, PIECE, [boxOf([x, low - d], [x + way * Math.min(HOOK, Math.abs(x)), low])])
      : [];
    return [...hook, ...boltDrawn(bench, [x, low], [x, top], { d, nutAt: long + top + thick })];
  });
}

/** What a foot stands on: its block with what is under it, or the slab that its anchors go into. */
function groundDrawn(bench: Bench, { foot, bolts }: JointAsk<'foot'>['joint'], wide: number) {
  const [long, , high] = foot.sizeMm;
  if (!CAST_FEET.includes(foot.kind))
    return partDrawn(bench, CONCRETE, [boxOf([-wide, 0], [wide, bolts.bolt.long + SLAB_PAST])]);
  const block = partDrawn(bench, CONCRETE, [boxOf([-long / 2, 0], [long / 2, high])]);
  const { bars } = foot;
  if (foot.kind !== 'tied' || bars === undefined) return block;
  const slab = partDrawn(bench, { ink: 'thin', fill: 'floor' }, [
    boxOf([-wide, high], [wide, high + bars.deepMm + SLAB_PAST / 2]),
  ]);
  const tie = [-1, 1].map((side) => {
    const x = side * (long / 2 - HOOK);
    return boxOf([x - bars.dMm / 2, high - bars.deepMm], [x + bars.dMm / 2, high + bars.deepMm]);
  });
  return [...slab, ...block, ...partDrawn(bench, { ink: 'soft', fill: 'soft' }, tie)];
}

export function footArt({ made, joint, words, room }: JointAsk<'foot'>): readonly DrawingMark[] {
  const { foot, holes, leg, view, bolts } = joint;
  const [plateLong, plateWide, thick] = foot.plateMm;
  const cast = CAST_FEET.includes(foot.kind);
  const [long, , high] = foot.sizeMm;
  const wide = cast ? long / 2 + 25 : plateLong / 2 + PAST;
  const deep = cast
    ? high + (foot.bars === undefined ? 0 : foot.bars.deepMm + SLAB_PAST / 2)
    : bolts.bolt.long + SLAB_PAST;
  const main = benchIn({ left: wide, right: wide, top: LEG_UP, low: deep }, mainRoom(room));
  const above = { ...view, up: cross3(UP, view.right) };
  const plan = benchIn(reachOf(plateLong / 2, plateWide / 2), sideRoom(room));
  const places = holes.map(({ atMm, acrossMm }): SteelSpot => [atMm - plateLong / 2, acrossMm]);
  const xs = places.map(([x]) => x);
  const low = plateWide / 2;
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  return [
    ...groundDrawn(main, joint, wide),
    ...anchorsDrawn(main, joint),
    ...(leg === null ? [] : barDrawn(main, lookOfBar(leg), barSeen(made, view, leg))),
    ...partDrawn(main, PLATE, [boxOf([-plateLong / 2, -thick], [plateLong / 2, 0])]),
    ...(cast ? [] : [namedOn(words.view.slab, onBench(main, [0, deep - 8]), wide * main.k)]),
    ...(cast
      ? [
          ...sizeDrawn(
            main,
            [
              [-long / 2, high],
              [long / 2, high],
            ],
            'under',
            { edge: deep },
          ),
          ...sizeDrawn(
            main,
            [
              [long / 2, 0],
              [long / 2, high],
            ],
            'right',
          ),
        ]
      : []),
    ...plateDrawn(plan, [plateLong, plateWide]),
    ...(leg === null ? [] : barDrawn(plan, lookOfBar(leg), barSeen(made, above, leg))),
    ...places.map((place, i) => holeDrawn(plan, place, holes[i]?.mm ?? 0)),
    viewNamed(plan, words.view.plate, 3),
    ...sizeDrawn(
      plan,
      [
        [left, low],
        [right, low],
      ],
      'under',
    ),
    ...sizeDrawn(
      plan,
      [
        [-plateLong / 2, low],
        [plateLong / 2, low],
      ],
      'under',
      { lane: 1 },
    ),
    ...(plateWide === plateLong
      ? []
      : sizeDrawn(
          plan,
          [
            [plateLong / 2, -low],
            [plateLong / 2, low],
          ],
          'right',
        )),
  ];
}
