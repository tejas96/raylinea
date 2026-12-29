import { sheetRoofs } from './drawing-buildings';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { headingDrawn } from './drawing-heading';
import type { DrawingMark, DrawingSheet, SheetMark, Spot } from './drawing-marks';
import { linesDrawn, marksOf, type Room, roundDrawn } from './drawing-pen';
import { planDrawn } from './drawing-plan';
import { lieIn, wordsPlaced } from './drawing-room';
import type { ShutdownAt, ShutdownStep } from './drawing-safety-words';
import {
  CABLE_WIDE,
  DISC,
  discDrawn,
  SWITCH_HEAD_H,
  SWITCH_LIST,
  SWITCH_PAD,
  SWITCH_PAPER,
  type SwitchPlanAsk,
  switchHead,
  switchList,
} from './drawing-switch-list';
import { notesBlock, stackOf } from './drawing-tables';
import { acrossOf, extentOf, northDrawn, scaleFor, type ViewPlace, viewIn } from './drawing-view';
import type { DrawingWords } from './drawing-words';
import type { GroundPoint } from './ground';
import { insideRings } from './panel-quads';
import type { WiringParts } from './wiring-parts';
import { shutdownOf } from './wiring-shutdown';

/**
 * The plan that hangs at the main switch, on an A4 sheet in its true size: where the panels are, where their cables
 * go, and in which order a person switches off what.
 */

const PLAN: Room = {
  x: SWITCH_PAPER.x + SWITCH_PAD,
  y: SWITCH_PAPER.y + SWITCH_HEAD_H + SWITCH_PAD,
  w: SWITCH_LIST.x - SWITCH_PAPER.x - SWITCH_PAD * 2,
  h: SWITCH_PAPER.h - SWITCH_HEAD_H - SWITCH_PAD * 2,
};
/** From this scale on the plan is seen from far off. */
const FAR_OFF = 1000;
/** Round the roofs, for the numbers. */
const ROUND_IT = 11;

/** Where each step of the list is on the plan. The DC box has no place of its own: it stands at its inverter. */
function spotsOf({
  plan,
  parts,
  places,
}: SwitchPlanAsk): Readonly<Record<ShutdownAt, readonly GroundPoint[]>> {
  const { boxes = [], batteries = [] } = plan.document.wiring ?? {};
  const placed = (all: readonly { readonly place: { readonly at: GroundPoint } | null }[]) =>
    all.flatMap(({ place }) => place?.at ?? []);
  const beside = (has: (part: WiringParts['boxes'][number]) => boolean) => {
    const ids = new Set(parts.boxes.filter(has).map(({ load }) => load.box.id));
    return placed(boxes.filter(({ id }) => ids.has(id)));
  };
  return {
    main_board: placed(places.stands.mains),
    board: placed(places.stands.boards),
    inverter: beside(({ load }) => load.spec?.dcSwitch !== 'no'),
    dc_box: beside(({ dcdb }) => dcdb !== null),
    combiner: placed(places.combiners),
    // Neither has a place in a design: the list says it in words.
    ...{ door: [], transformer: [] },
    battery: placed(batteries),
  };
}

/** The numbers of the steps with a thing to switch off that the plan does not show. */
function stepsAway(ask: SwitchPlanAsk, steps: readonly ShutdownStep[]): readonly number[] {
  const spots = spotsOf(ask);
  const stacks = ask.plan.document.wiring?.batteries?.length ?? 0;
  return steps.flatMap(({ at, many }, i) =>
    spots[at].length < (at === 'battery' ? stacks : many) ? [i + 1] : [],
  );
}

/** The panels' cables from above, each stretch once however many lie in it. */
function dcWays({ wired: { cables }, places }: SwitchPlanAsk): readonly (readonly GroundPoint[])[] {
  const ways = [
    ...cables.strings.flatMap(({ box, ends, jumps }) => (box === null ? [] : [...ends, ...jumps])),
    ...cables.combiners.map(({ way }) => way),
  ];
  const seen = new Set<string>();
  const key = ({ east, north }: GroundPoint) => `${east.toFixed(2)},${north.toFixed(2)}`;
  return ways.flatMap((way) => {
    const points = places.pathOf(way);
    return points.slice(1).flatMap((to, i) => {
      const from = points[i] as GroundPoint;
      const ends = [key(from), key(to)].sort();
      const stretch = ends.join(' ');
      if (ends[0] === ends[1] || seen.has(stretch)) return [];
      seen.add(stretch);
      return [[from, to]];
    });
  });
}

/** Steps nearer to each other than this on the paper have their numbers side by side. */
const TOGETHER = 9;
/** From a place to its first number, and from one number to the next. */
const OUT = 9;
const NEXT = DISC * 2 + 0.6;

interface Stop {
  readonly at: Spot;
  readonly numbers: Set<number>;
}

function stopsOf(ask: SwitchPlanAsk, steps: readonly ShutdownStep[], put: ViewPlace['put']) {
  const spots = spotsOf(ask);
  const stops: Stop[] = [];
  steps.forEach(({ at: which }, i) => {
    for (const point of spots[which]) {
      const at = put(point);
      const near = stops.find(
        (stop) => Math.hypot(stop.at[0] - at[0], stop.at[1] - at[1]) < TOGETHER,
      );
      if (near === undefined) stops.push({ at, numbers: new Set([i + 1]) });
      else near.numbers.add(i + 1);
    }
  });
  return stops;
}

/** The numbers of the steps beside their places, each group where nothing else stands, and off the roofs if it can. */
function stopsDrawn(
  stops: readonly Stop[],
  outlines: readonly (readonly Spot[])[],
): readonly DrawingMark[] {
  const room = wordsPlaced();
  const amid: Spot = [PLAN.x + PLAN.w / 2, PLAN.y + PLAN.h / 2];
  const rings = outlines.map((ring) => ring.map(([east, north]) => ({ east, north })));
  const inside = (east: number, north: number) =>
    rings.some((ring) => insideRings({ east, north }, [ring]));
  const onRoof = ([x, y]: Spot) =>
    inside(x - DISC, y) || inside(x + DISC, y) || inside(x, y - DISC) || inside(x, y + DISC);
  return stops.flatMap(({ at, numbers }) => {
    const [side, down] = [at[0] < amid[0] ? -1 : 1, at[1] < amid[1] ? -1 : 1];
    const ways = [
      [side, 0],
      [0, down],
      [-side, 0],
      [0, -down],
    ].map(([right = 0, low = 0]) => {
      // They read from the left, or from the top, on whichever side they stand.
      const read = right + low > 0 ? [...numbers] : [...numbers].reverse();
      const spots = read.map((number, i): readonly [Spot, number] => [
        [at[0] + right * (OUT + i * NEXT), at[1] + low * (OUT + i * NEXT)],
        number,
      ]);
      return {
        first: spots[0]?.[0] ?? at,
        discs: spots.flatMap((each) => discDrawn(...each)),
        off: spots.every(([spot]) => !onRoof(spot)),
      };
    });
    const best = [...ways.filter(({ off }) => off), ...ways.filter(({ off }) => !off)];
    const free = best.find(({ discs }) => lieIn(PLAN, discs) && room.take(discs)) ?? best[0];
    if (free === undefined) return [];
    return [
      linesDrawn('act', 0.6, [[at, free.first]]),
      roundDrawn({ ink: 'paper', fill: 'act', wide: 0.3 }, at, 1.4),
      ...free.discs,
    ];
  });
}

/** `null`: the design has no roof with panels to show. */
export function switchPlan(ask: SwitchPlanAsk, words: DrawingWords): DrawingSheet | null {
  const { plan, upDeg, wired, parts } = ask;
  const roofs = sheetRoofs(plan, upDeg, PLAN).flat();
  if (roofs.length === 0) return null;
  const { signs } = words.electric.safety;
  const steps = shutdownOf(wired, parts);
  const across = acrossOf(upDeg);
  const all = extentOf([
    ...roofs.flatMap((i) => plan.document.roofs[i]?.corners ?? []).map(across),
    ...Object.values(spotsOf(ask)).flat().map(across),
  ]);
  const inside: Room = {
    x: PLAN.x + ROUND_IT,
    y: PLAN.y + ROUND_IT,
    w: PLAN.w - ROUND_IT * 2,
    h: PLAN.h - ROUND_IT * 2,
  };
  const place = viewIn(all, upDeg, scaleFor(all, inside), inside);
  // On a site of many buildings the cables lie so close that they would hide the panels.
  const thin = place.scale < FAR_OFF ? 1 : 0.4;
  const outlines = roofs.map((i) => (plan.document.roofs[i]?.corners ?? []).map(place.put));
  const ways = dcWays(ask).map((way) => way.map(place.put));
  const marks: readonly SheetMark[] = [
    ...planDrawn(plan, roofs, place),
    ...marksOf('cable', ways.length === 0 ? [] : [linesDrawn('warn', CABLE_WIDE * thin, ways)]),
    ...marksOf('number', stopsDrawn(stopsOf(ask, steps, place.put), outlines)),
  ];
  const north: Spot = [SWITCH_LIST.x + SWITCH_LIST.w - 9, SWITCH_LIST.y + SWITCH_LIST.h - 9];
  return {
    code: 'E-08',
    page: [
      ...headingDrawn(signs.plan.title, signs.plan.under, {
        ...{ x: DRAWING_BODY.x + 6, y: DRAWING_BODY.y + 2, w: DRAWING_BODY.w - 12 },
      }),
      ...marksOf('plate', [
        ...switchHead(ask, words),
        ...switchList(ask, steps, stepsAway(ask, steps), words),
      ]),
      ...marksOf('north', northDrawn(upDeg, north, words.north)),
      ...stackOf(
        [notesBlock(words.notes, [signs.notes.print, signs.notes.beside], DRAWING_COLUMN.w)],
        DRAWING_COLUMN,
      ),
    ],
    views: [place.view(marks)],
  };
}
