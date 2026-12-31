import { MM_PER_M } from '../format/measurement';
import type { SteelJointFacts } from '../format/steel-joint-facts';
import {
  type BarSeen,
  type Bench,
  barDrawn,
  barSeen,
  benchIn,
  boltDrawn,
  boxOf,
  holeDrawn,
  namedOn,
  onBench,
  type PartLook,
  partDrawn,
  reachOf,
  type SteelSpot,
  sizeDrawn,
} from './drawing-joints-bench';
import {
  CONCRETE,
  type JointAsk,
  lookOfBar,
  PAST,
  PIECE,
  PLATE,
  wideRoom,
} from './drawing-joints-room';
import type { DrawingMark } from './drawing-marks';
import { holeMmOf, plyOf } from './steel-bolt-fit';
import { END_CLAMP_OUT_M, joinHolesOf } from './steel-holes-spots';
import { JOIN_PLATE_M } from './steel-maker-joins';

/** The pictures of what stands along a bar: where two pieces of it meet, and what holds the panels on it. */

const HALF_PIECE = (JOIN_PLATE_M * MM_PER_M) / 2;
/** The gap between two pieces of a bar as it is drawn. */
const CUT = 1.5;

/** Two pieces of a bar that meet: a piece of the bar on its web, or a smaller tube in it. */
export function joinArt(
  { joint, words, room }: JointAsk<'splice' | 'sleeve'>,
  joints: Pick<SteelJointFacts, 'edgeHoles'>,
): readonly DrawingMark[] {
  const { bar, by, bolts, of } = joint;
  const half = (bar.size?.h ?? by.h) / 2;
  const reach = HALF_PIECE + PAST;
  const bench = benchIn(reachOf(reach, half), wideRoom(room, 22));
  const look = lookOfBar(bar);
  const mm = holeMmOf(bolts.bolt);
  const [piece, tube] = [by.h / 2, of === 'sleeve'];
  const places = joinHolesOf(mm, joints).map((at) => at * MM_PER_M);
  const [inner = 0, outer = 0] = places.slice(2);
  const under = (to: number, lane: number) =>
    sizeDrawn(
      bench,
      [
        [lane === 2 ? -to : 0, half],
        [to, half],
      ],
      'under',
      { lane },
    );
  const byMaker = by.mat === 'aluminium';
  return [
    ...partDrawn(bench, look, [
      boxOf([-reach, -half], [-CUT, half]),
      boxOf([CUT, -half], [reach, half]),
    ]),
    ...partDrawn(bench, tube ? { ink: 'soft', fill: 'glass' } : PLATE, [
      boxOf([-HALF_PIECE, -piece], [HALF_PIECE, piece]),
    ]),
    ...partDrawn(bench, { ink: 'ink', fill: 'ink' }, [boxOf([-CUT / 2, -half], [CUT / 2, half])]),
    ...(byMaker ? [] : places.map((x) => holeDrawn(bench, [x, 0], mm))),
    namedOn(words.view[of], [bench.at[0], bench.room.y - 3], bench.room.w),
    ...(byMaker ? [] : [...under(inner, 0), ...under(Math.round(outer), 1)]),
    ...under(HALF_PIECE, 2),
  ];
}

/** No section is this wide: a wider bar is seen from its side. */
const END_ON_WIDE = 180;
/** The height of a panel's frame that is drawn where nobody gave it. */
const FRAME_DRAWN = 35;
/** And the gap between two panels, where nobody gave it. */
const GAP_DRAWN = 20;
/** A clamp's own thickness, and how far it lies on a panel. */
const CLAMP = { thick: 4, on: 12 };
const PANEL: PartLook = { ink: 'panel', fill: 'glass' };
const OUT = END_CLAMP_OUT_M * MM_PER_M;

/** A panel's frame from its end, from `from` to the end of the picture. */
const panelDrawn = (bench: Bench, from: number, to: number, high: number) =>
  partDrawn(bench, PANEL, [boxOf([Math.min(from, to), -high], [Math.max(from, to), 0])]);

/** A bar seen from its end stands under its bolt; one that runs past keeps its own place. */
function underBolt({ rings, holes }: BarSeen, x: number): BarSeen {
  const xs = rings.flat().map(([right]) => right);
  const [left, right] = [Math.min(...xs), Math.max(...xs)];
  if (right - left > END_ON_WIDE) return { rings, holes };
  const by = x - (left + right) / 2;
  const moved = (ring: readonly SteelSpot[]) => ring.map(([a, b]): SteelSpot => [a + by, b]);
  return { rings: rings.map(moved), holes: holes.map(moved) };
}

/** What holds the panels on a bar: a clamp between two, one at the edge, or a bolt through the panel's own hole. */
export function clampArt({
  made,
  joint,
  words,
  room,
}: JointAsk<'mid' | 'end' | 'panel_bolt'>): readonly DrawingMark[] {
  const { of, on, bolts, held, view } = joint;
  const { d, long } = bolts.bolt;
  const high = held.frameMm ?? FRAME_DRAWN;
  const [gap = GAP_DRAWN, ...gaps] = held.gapsMm;
  const barHigh = on?.size?.h ?? 0;
  const reach = 120;
  const top = of === 'panel_bolt' ? 10 : high + 16;
  const bench = benchIn(
    { left: reach, right: reach, top: Math.max(top, high + 4), low: barHigh + 6 },
    wideRoom(room, 12),
  );
  const half = gap / 2;
  const x = of === 'end' ? OUT : 0;
  const start = of === 'panel_bolt' ? -CLAMP.thick : -high - CLAMP.thick;
  const ply = on?.size === undefined ? 0 : plyOf(on.size, barHigh).mm;
  const clamp = {
    mid: [boxOf([-half - CLAMP.on, start], [half + CLAMP.on, -high])],
    end: [
      boxOf([-CLAMP.on, start], [OUT * 2, -high]),
      boxOf([OUT * 2 - CLAMP.thick, start], [OUT * 2, 0]),
    ],
    panel_bolt: [],
  }[of];
  const panels = {
    mid: [...panelDrawn(bench, -half, -reach, high), ...panelDrawn(bench, half, reach, high)],
    end: panelDrawn(bench, 0, -reach, high),
    panel_bolt: panelDrawn(bench, -20, reach, high),
  }[of];
  const named = (at: SteelSpot) => namedOn(words.view.panel, onBench(bench, at), 30);
  const name = -high / 2 + 4;
  const size: readonly [number, number] = of === 'mid' ? [-half, half] : [0, OUT];
  return [
    ...(on === null ? [] : barDrawn(bench, lookOfBar(on), underBolt(barSeen(made, view, on), x))),
    ...panels,
    ...boltDrawn(bench, [x, start], [x, start + long], { d, nutAt: -start + ply }),
    ...partDrawn(bench, PIECE, clamp),
    named([-reach / 2, name]),
    ...(of === 'mid' ? [named([reach / 2, name])] : []),
    ...(of === 'panel_bolt' || (of === 'mid' && (gaps.length > 0 || held.gapsMm.length === 0))
      ? []
      : sizeDrawn(
          bench,
          [
            [size[0], 0],
            [size[1], 0],
          ],
          'under',
          { edge: barHigh + 6 },
        )),
  ];
}

/** What holds a rail to a roof: its place under the rail alone, for the part itself is its maker's. */
export function holderArt({
  made,
  joint,
  words,
  room,
}: JointAsk<'holder'>): readonly DrawingMark[] {
  const { on, view } = joint;
  if (on === null) return [];
  const seen = barSeen(made, view, on);
  const downs = seen.rings.flat().map(([, down]) => down);
  const [top, low] = [Math.min(...downs), Math.max(...downs)];
  const reach = 130;
  const bench = benchIn(
    { left: reach, right: reach, top: Math.max(10, -top) + 20, low: 25 },
    wideRoom(room, 2),
  );
  return [
    ...partDrawn(bench, CONCRETE, [boxOf([-reach, 0], [reach, 25])]),
    ...partDrawn(bench, PIECE, [boxOf([-18, Math.min(low, -4)], [18, 0])]),
    ...barDrawn(bench, lookOfBar(on), seen),
    namedOn(words.view.roof, onBench(bench, [-reach / 2, 17]), 30),
  ];
}
