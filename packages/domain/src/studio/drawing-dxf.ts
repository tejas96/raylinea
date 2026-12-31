import {
  DRAWING_DASH_MM,
  DRAWING_MM,
  type DrawingInk,
  type DrawingPart,
  type DrawingView,
  type DrawnLine,
  type DrawnLogo,
  type DrawnRound,
  type DrawnSheet,
  type DrawnWords,
  LOGO_LETTERS,
  type SheetMark,
  type Spot,
  VIEWS_SHEET,
} from './drawing-marks';
import { CAPS } from './drawing-pen';
import {
  type DxfAt,
  type DxfBox,
  type DxfFile,
  type DxfLook,
  type DxfWords,
  dxfFile,
} from './dxf-write';
import type { Stored } from './roof-parts';

/**
 * The sheets of a design as one CAD file, side by side in metres with north up: the first plan stands in its
 * true place from the point that the site is measured from, and a length on any plan is the length on the ground.
 */

/** The layer of each part of a sheet. */
const LAYERS: Readonly<Record<DrawingPart, string>> = {
  frame: 'PV-FRAME',
  title: 'PV-TITLE',
  table: 'PV-TABLE',
  legend: 'PV-LEGEND',
  note: 'PV-NOTE',
  north: 'PV-NORTH',
  scale: 'PV-SCALE',
  roof: 'PV-ROOF',
  wall: 'PV-ROOF-WALL',
  fold: 'PV-ROOF-FOLD',
  hole: 'PV-ROOF-HOLE',
  thing: 'PV-OBJECT',
  panel: 'PV-PANEL',
  walkway: 'PV-WALKWAY',
  rail: 'PV-RAIL',
  narrow: 'PV-NARROW',
  start: 'PV-START',
  equipment: 'PV-EQUIPMENT',
  size: 'PV-DIMENSION',
  number: 'PV-NUMBER',
  name: 'PV-NAME',
  level: 'PV-LEVEL',
  cable: 'PV-CABLE',
  symbol: 'PV-SYMBOL',
  board: 'PV-BOARD',
  earth: 'PV-EARTH',
  leg: 'PV-LEG',
  steel: 'PV-STEEL',
  block: 'PV-FOUNDATION',
  point: 'PV-POINT',
  string: 'PV-STRING',
  plate: 'PV-LABEL',
  cloud: 'PV-CLOUD',
};

/** The colour of each ink, by the numbers that every CAD program knows; 7 is black on white and white on black. */
const COLOURS: Readonly<Record<DrawingInk, number>> = {
  ink: 7,
  soft: 8,
  thin: 9,
  size: 1,
  panel: 5,
  glass: 5,
  floor: 9,
  thing: 8,
  tight: 30,
  head: 9,
  guard: 3,
  warn: 1,
  paper: 7,
  earth: 3,
  sun: 30,
  act: 5,
  safe: 3,
  shock: 2,
  string_1: 5,
  string_2: 1,
  string_3: 3,
  string_4: 30,
  string_5: 6,
  string_6: 4,
};

/** What the file has for a word of a sheet. One that a later release put there stops the file: it is kept for good. */
function knownIn<Word extends string, Value>(
  of: Readonly<Record<Word, Value>>,
  word: Stored<Word>,
): Value {
  const value = (of as Readonly<Record<string, Value | undefined>>)[word];
  if (value === undefined) throw new Error(`a CAD file has nothing for "${word}"`);
  return value;
}

const MM_A_METRE = 1000;
/** The scale of a file with no plan. */
const PLAIN_SCALE = 100;
/** Between two sheets, as a share of how wide a sheet is. */
const APART = 0.1;
/** The note over the first sheet: its size, and how far over the sheet it stands, in the sheet's millimetres. */
const NOTE_MM = 6;

/** A sheet on the ground: metres for each of its millimetres, the way it is turned, and where its top left corner is. */
interface Laid {
  readonly sheet: DrawnSheet;
  readonly metres: number;
  readonly turnDeg: number;
  readonly corner: DxfAt;
}

/** So many millimetres right and down on a sheet, in metres to the east and to the north. */
function stepOf({ metres, turnDeg }: Omit<Laid, 'corner' | 'sheet'>, [right, down]: Spot): DxfAt {
  const [sin, cos] = [Math.sin((turnDeg * Math.PI) / 180), Math.cos((turnDeg * Math.PI) / 180)];
  return [(right * cos + down * sin) * metres, (right * sin - down * cos) * metres];
}

const plus = ([east, north]: DxfAt, [dEast, dNorth]: DxfAt): DxfAt => [
  east + dEast,
  north + dNorth,
];

const placed = (laid: Laid, at: Spot): DxfAt => plus(laid.corner, stepOf(laid, at));

function boxOf(laid: Laid): DxfBox {
  const { wide, deep } = DRAWING_MM;
  const corners = (
    [
      [0, 0],
      [wide, 0],
      [wide, deep],
      [0, deep],
    ] as const
  ).map((at) => placed(laid, at));
  const [east, north] = [corners.map(([at]) => at), corners.map(([, at]) => at)];
  return {
    least: [Math.min(...east), Math.min(...north)],
    most: [Math.max(...east), Math.max(...north)],
  };
}

/** The metres of a sheet's millimetre: of its view with the most of them, so that no other grows over what stands beside it. */
const metresOf = (views: readonly DrawingView[], elseScale: number): number =>
  Math.max(...(views.length === 0 ? [elseScale] : views.map(({ scale }) => scale))) / MM_A_METRE;

/** A view of a scale of its own as it lies on its sheet: about its place there, each length of it as on the ground. */
function viewOn(laid: Laid, { scale, at }: DrawingView): Laid {
  const own = { ...laid, metres: scale / MM_A_METRE };
  const [east, north] = stepOf(own, at);
  return { ...own, corner: plus(placed(laid, at), [-east, -north]) };
}

/** Each sheet in its place: the first plan where it is on the ground, the others beside it with their tops level. */
function laidOut(sheets: readonly DrawnSheet[]): readonly Laid[] {
  const first = Math.max(
    0,
    sheets.findIndex(({ views }) => views.length > 0),
  );
  const elseScale = sheets[first]?.views[0]?.scale ?? PLAIN_SCALE;
  const own = sheets.map((sheet): Laid => {
    const [view] = sheet.views;
    const lies = { metres: metresOf(sheet.views, elseScale), turnDeg: -(view?.upDeg ?? 0) };
    if (view === undefined) return { sheet, ...lies, corner: [0, 0] };
    const [east, north] = stepOf(lies, view.at);
    return { sheet, ...lies, corner: [view.ground.east - east, view.ground.north - north] };
  });
  const start = own[first];
  if (start === undefined) return [];
  const { least, most } = boxOf(start);
  const gap = DRAWING_MM.wide * start.metres * APART;
  /** `edge`: where the sheet before it ends, on the side that they grow to. */
  const beside = (of: readonly Laid[], edge: number, way: 1 | -1): readonly Laid[] => {
    const [next, ...rest] = of;
    if (next === undefined) return [];
    const box = boxOf(next);
    const east = way === 1 ? edge + gap - box.least[0] : edge - gap - box.most[0];
    const moved = { ...next, corner: plus(next.corner, [east, most[1] - box.most[1]]) };
    return [moved, ...beside(rest, (way === 1 ? box.most[0] : box.least[0]) + east, way)];
  };
  return [
    ...[...beside(own.slice(0, first).reverse(), least[0], -1)].reverse(),
    start,
    ...beside(own.slice(first + 1), most[0], 1),
  ];
}

const lettersOf = ({ letters, at, wide, high }: DrawnLogo): DrawnWords => {
  const size = high * LOGO_LETTERS;
  const middle: Spot = [at[0] + wide / 2, at[1] + (high + size * CAPS) / 2];
  return { is: 'words', ink: 'soft', text: letters, at: middle, size, from: 'middle', bold: true };
};

const wordsOn = (laid: Laid, words: DrawnWords): DxfWords => ({
  at: placed(laid, words.at),
  text: words.text,
  high: words.size * CAPS * laid.metres,
  turnDeg: laid.turnDeg + (words.turnDeg ?? 0),
  from: words.from,
  font: words.serif === true ? 'serif' : words.bold === true ? 'bold' : 'plain',
});

/** The line of a mark in the file. With no line of its own it is a fill, which is shown by its edge; one of paper only hides what is under it. */
function edgeOf({ wide, ink, fill }: DrawnLine | DrawnRound): Stored<DrawingInk> | null {
  if (wide > 0) return ink;
  return fill === undefined || fill === 'paper' ? null : fill;
}

function linesOn(laid: Laid, { at }: DrawnLine): readonly (readonly DxfAt[])[] {
  return at.map((line) =>
    Array.from({ length: Math.floor(line.length / 2) }, (_, i) =>
      placed(laid, [line[2 * i] as number, line[2 * i + 1] as number]),
    ),
  );
}

/** One mark of a sheet or of a view on it; `dash`: the file's dashed line for its scale. */
function drawnIn(file: DxfFile, laid: Laid, mark: SheetMark, dash: number): void {
  const look = (ink: Stored<DrawingInk>): DxfLook => ({
    layer: knownIn(LAYERS, mark.of),
    colour: knownIn(COLOURS, ink),
  });
  if (mark.is === 'words') {
    file.words(look(mark.ink), wordsOn(laid, mark));
    return;
  }
  if (mark.is === 'logo') {
    file.words(look('soft'), wordsOn(laid, lettersOf(mark)));
    return;
  }
  const ink = edgeOf(mark);
  if (ink === null) return;
  if (mark.is === 'round') {
    file.round(look(ink), placed(laid, mark.at), mark.r * laid.metres);
    return;
  }
  const line = { ...look(ink), dash: mark.dashed === true ? dash : null };
  for (const ways of linesOn(laid, mark)) file.line(line, ways, mark.closed === true);
}

/** The sheets as the text of a DXF file, but for the 3D views: a picture has no lines for a CAD program. `note`: what a person has to know who opens it. */
export function drawingsDxf(set: readonly DrawnSheet[], note: string): string {
  const laid = laidOut(set.filter(({ code }) => code !== VIEWS_SHEET));
  const boxes = laid.map(boxOf);
  const drawn = laid.map((each) => {
    const { frame, page, views } = each.sheet;
    return [
      ...views.map((view) => [viewOn(each, view), view.marks] as const),
      [each, [...page, ...frame]] as const,
    ];
  });
  const scales = [...new Set(drawn.flat().map(([{ metres }]) => metres))];
  const file = dxfFile({
    layers: Object.values(LAYERS),
    dashes: scales.map((metres) => DRAWING_DASH_MM.map((long) => long * metres)),
    boxes,
  });
  for (const [on, marks] of drawn.flat())
    for (const mark of marks) drawnIn(file, on, mark, scales.indexOf(on.metres));
  const [first] = laid;
  const [box] = boxes;
  if (first !== undefined && box !== undefined) {
    const high = NOTE_MM * first.metres;
    const at: DxfAt = [box.least[0], box.most[1] + high];
    const words = { at, text: note, high, turnDeg: 0, from: 'start', font: 'bold' } as const;
    file.words({ layer: LAYERS.note, colour: COLOURS.warn }, words);
  }
  return file.text();
}
