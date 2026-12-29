import type { EarthPart } from './cables';
import { type BuildAsk, boxStandsOf } from './drawing-boxes';
import { marksCut } from './drawing-cut';
import {
  EARTH_LOOKS,
  type EarthLook,
  earthFacts,
  earthLegend,
  earthLostSaid,
  earthNotes,
  pitPlaces,
  pitsGrid,
} from './drawing-earth-lists';
import {
  type EarthGroup,
  type EarthSheet,
  earthSheets,
  LISTS_W,
  planRoom,
  windowOf,
} from './drawing-earth-sheets';
import { equipmentBox } from './drawing-equipment';
import { DRAWING_BODY, DRAWING_COLUMN } from './drawing-frame';
import { HEADING_H, headingDrawn } from './drawing-heading';
import type { DrawingMark, DrawingSheet, SheetMark, Spot } from './drawing-marks';
import { keyDrawn, PART_ROOM, PART_WINDOW, SIDE_W as SIDE_KEY_W } from './drawing-part-key';
import { linesDrawn, marksOf, roundDrawn } from './drawing-pen';
import { laSign, PIT_H, pitCutOpen, pitSign } from './drawing-pit';
import { guardsOn, planDrawn } from './drawing-plan';
import { roomOf, roomsMeet } from './drawing-room';
import { gridBlock, stackHigh, stackOf } from './drawing-tables';
import {
  northDrawn,
  ringOn,
  scaleBar,
  scaleFor,
  startMark,
  type ViewPlace,
  viewIn,
  waysOn,
} from './drawing-view';
import { placeKey, stretchesOnce } from './drawing-ways';
import type { DrawingWords } from './drawing-words';
import type { GroundPoint } from './ground';
import { rodsOf } from './panels-safety';

/** E-05, the earthing drawing: every pit, every earth wire and every joint that the design makes. */

const TOP = DRAWING_BODY.y + HEADING_H;

/** Where the earth goes, from above and once for all sheets. */
interface EarthLaid {
  readonly ways: Readonly<Record<EarthLook, readonly (readonly GroundPoint[])[]>>;
  /** Where a wire is bolted to the steel. */
  readonly joints: readonly GroundPoint[];
  readonly pits: readonly GroundPoint[];
  readonly boxes: readonly GroundPoint[];
  readonly rods: readonly GroundPoint[];
  /** The names of what finds no way to a pit. */
  readonly lost: readonly string[];
}

const LOOK_OF = {
  ...{ frames: 'cable', boxes: 'cable', joint: 'joins', lightning: 'strip' },
} as const satisfies Readonly<Record<EarthPart, EarthLook>>;

function earthLaid(ask: BuildAsk, words: DrawingWords): EarthLaid {
  const { wired, places, plan } = ask;
  const { wires, frames, pits } = wired.cables.earth;
  const paths = wires.map(({ part, way }) => ({ look: LOOK_OF[part], path: places.pathOf(way) }));
  const of = (mine: EarthLook) =>
    stretchesOnce(paths.flatMap(({ look, path }) => (look === mine ? [path] : [])));
  const steel = frames.map(({ ends, lost }) => ({ lost, line: ends.map(places.placeOf) }));
  // A wire that ends where a frame does is bolted to it there.
  const ends = new Set(
    paths.flatMap(({ path }) => [path[0], path.at(-1)].flatMap((at) => (at ? placeKey(at) : []))),
  );
  const boxes = boxStandsOf(ask, words);
  return {
    ways: {
      ...{ cable: of('cable'), joins: of('joins'), strip: of('strip') },
      steel: steel.flatMap(({ lost, line }) => (lost ? [] : [line])),
      lost: steel.flatMap(({ lost, line }) => (lost ? [line] : [])),
    },
    joints: steel.flatMap(({ line }) => line.filter((at) => ends.has(placeKey(at)))),
    pits: pits.map(({ at }) => places.placeOf({ ...at, up: 0 })),
    boxes: boxes.flatMap(({ place }) => place?.at ?? []),
    rods: rodsOf(plan.document).map(({ at }) => at),
    lost: earthLostSaid(ask, boxes, words),
  };
}

const JOINT_MM = 1;
/** Thicker than the wire it stands on. */
const JOINT_LEAST_MM = 0.65;
const JOINT_M = 0.1;

/** The earth on a plan: the steel under its wires, then the joints and the pits; `false`: no steel and no joint. */
function earthMarks(
  { ways, joints, pits, boxes, rods }: EarthLaid,
  place: ViewPlace,
  steel: boolean,
) {
  const line = (look: EarthLook): readonly DrawingMark[] => {
    const { ink, wide, dashed } = EARTH_LOOKS[look];
    return ways[look].length === 0
      ? []
      : [linesDrawn(ink, wide, waysOn(place, ways[look]), dashed)];
  };
  const r = Math.max(JOINT_LEAST_MM, Math.min(JOINT_MM, JOINT_M * place.k));
  return {
    lines: marksOf('earth', [
      ...(steel ? (['steel', 'lost'] as const) : []).flatMap(line),
      ...(['joins', 'cable', 'strip'] as const).flatMap(line),
      ...(steel ? joints : []).map((at) =>
        roundDrawn({ ink: 'earth', fill: 'earth', wide: 0 }, place.put(at), r),
      ),
    ]),
    signs: [
      ...marksOf('equipment', [
        ...boxes.map((at) => equipmentBox(place.put(at))),
        ...rods.map((at) => laSign(place.put(at))),
      ]),
      ...marksOf(
        'earth',
        pits.flatMap((at, i) => pitSign(i + 1, place.put(at))),
      ),
    ],
  };
}

/** What the first sheet has at the left: which wire goes to which pit, where each is, and what it is made of. */
function pitsBeside(
  ask: BuildAsk,
  place: ViewPlace,
  { corner, lost }: Pick<EarthGroup, 'corner'> & Pick<EarthLaid, 'lost'>,
  words: DrawingWords,
): readonly SheetMark[] {
  const at = { x: DRAWING_BODY.x + 6, y: TOP + 2 };
  const grids = [gridBlock(pitsGrid(ask, lost, words))];
  if (ask.wired.cables.earth.pits.length === 0) return stackOf(grids, { ...at, w: LISTS_W - 8 });
  const listed = [...grids, gridBlock(pitPlaces(ask, place, corner, words))];
  const y = Math.min(at.y + stackHigh(listed) + 14, DRAWING_BODY.y + DRAWING_BODY.h - PIT_H);
  return [
    ...stackOf(listed, { ...at, w: LISTS_W - 8 }),
    ...pitCutOpen(ask.wired.facts.earth, { x: at.x, y }, words),
  ];
}

function earthSheet(
  ask: BuildAsk,
  laid: EarthLaid,
  { group, first, shows }: EarthSheet,
  words: DrawingWords,
): DrawingSheet {
  const { plan, upDeg } = ask;
  const { roofs, corner } = group;
  const part = typeof shows === 'object' ? shows : null;
  const window = part === null ? windowOf(first) : PART_WINDOW;
  const room = part === null ? planRoom(first) : PART_ROOM;
  const extent = part ?? group.extent;
  const place = viewIn(extent, upDeg, scaleFor(extent, room), room);
  const tables = plan.tables.filter(({ ring }) => roomsMeet(roomOf(ringOn(place, ring)), window));
  const { lines, signs } = earthMarks(laid, place, shows !== 'parts');
  const { earth } = words.electric.build;
  const edge = DRAWING_BODY.x + DRAWING_BODY.w;
  const north: Spot = [edge - 18, DRAWING_BODY.y + 20];
  const bar: Spot = [edge - 6, DRAWING_BODY.y + DRAWING_BODY.h - 12];
  const has = {
    rods: laid.rods.length > 0,
    guards: guardsOn(plan.document, roofs).many > 0,
    steel: shows !== 'parts',
    start: first,
  };
  return {
    code: 'E-05',
    page: [
      ...headingDrawn(words.title('E-05'), shows === 'parts' ? earth.parts : earth.under, {
        ...{ x: DRAWING_BODY.x + 6, y: DRAWING_BODY.y + 2, w: DRAWING_BODY.w - SIDE_KEY_W },
      }),
      ...marksOf('north', northDrawn(upDeg, north, words.north)),
      ...marksOf('scale', scaleBar(place, bar, words)),
      ...(first ? pitsBeside(ask, place, { corner, lost: laid.lost }, words) : []),
      ...(part === null ? [] : keyDrawn(plan, roofs, { upDeg, shown: part }, words)),
      ...stackOf(
        [...earthFacts(ask, words), earthLegend(ask, has, words), earthNotes(ask, words)],
        DRAWING_COLUMN,
      ),
    ],
    views: [
      place.view([
        ...marksCut([...planDrawn({ ...plan, tables }, roofs, place), ...lines], window),
        ...(first ? marksOf('start', startMark(place.spot(corner))) : []),
        ...marksCut(signs, window),
      ]),
    ],
  };
}

/** The earthing drawing, on as many sheets as the site takes; none where the design has nothing to earth. */
export function earthDrawing(ask: BuildAsk, words: DrawingWords): readonly DrawingSheet[] {
  const { wires, frames, pits, lost } = ask.wired.cables.earth;
  if (wires.length + frames.length + pits.length + lost.length === 0) return [];
  const laid = earthLaid(ask, words);
  const sheets = earthSheets(ask, [...laid.pits, ...laid.boxes, ...laid.rods]);
  return sheets.map((sheet) => earthSheet(ask, laid, sheet, words));
}
