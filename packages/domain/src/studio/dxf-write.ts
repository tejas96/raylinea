/**
 * The text of a CAD file (DXF R12, which every CAD program reads): lines, circles and words, each on its layer.
 * It knows nothing of what they are of.
 */

import type { WordEnd } from './drawing-marks';

/** A place, to the right and up, in the units of the file. */
export type DxfAt = readonly [number, number];

export interface DxfBox {
  readonly least: DxfAt;
  readonly most: DxfAt;
}

export interface DxfLook {
  readonly layer: string;
  /** By the numbers that every CAD program knows. */
  readonly colour: number;
}

export interface DxfWords {
  /** On the line the letters stand on. */
  readonly at: DxfAt;
  readonly text: string;
  /** How high a capital stands. */
  readonly high: number;
  /** Turned to the left. */
  readonly turnDeg: number;
  readonly from: WordEnd;
  readonly font: DxfFont;
}

/** The fonts of a file: ones that a computer with a CAD program has. */
const FONTS = { plain: 'arial.ttf', bold: 'arialbd.ttf', serif: 'times.ttf' } as const;
export type DxfFont = keyof typeof FONTS;
const styleOf = (font: DxfFont) => `PV-${font.toUpperCase()}`;
const dashOf = (at: number) => `PV-DASHED-${at + 1}`;

export interface DxfFile {
  /** `dash`: which of the file's dashed lines it is; `null`: it is whole. */
  readonly line: (
    look: DxfLook & { readonly dash: number | null },
    ways: readonly DxfAt[],
    closed: boolean,
  ) => void;
  readonly round: (look: DxfLook, at: DxfAt, r: number) => void;
  readonly words: (look: DxfLook, words: DxfWords) => void;
  readonly text: () => string;
}

const VERSION = 'AC1009';
const PLACES = 4;
/** How the words stand to their place, by the file's numbers. */
const FROM = { start: 0, middle: 1, end: 2 } as const;
/** The one way that a line type is laid along a line, and how round a circle is drawn on the screen: both as every file has them. */
const [ALIGNED, ROUNDNESS] = [65, 1000];
/** How much more than the drawing the first look at it shows. */
const ROOM = 1.1;

/** What the file reads as an order of its own: `^` before a letter, and `%%`. */
const ORDER = /\^|%(?=%)/g;
const NOT_PLAIN = /[^\x20-\x7e]/g;
const byNumber = (half: string): string =>
  `\\U+${half.charCodeAt(0).toString(16).toUpperCase().padStart(4, '0')}`;

/** Words as the file keeps them: a line end would begin a new entry, so it is a space; a letter that is not plain is written by its number. */
const written = (text: string): string =>
  text
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, ' ')
    .replace(ORDER, byNumber)
    .replace(NOT_PLAIN, byNumber);

type Pair = readonly [code: number, value: string | number];

const number = (value: number): string => String(Number(value.toFixed(PLACES)) + 0);
const at = (first: number, [right, up]: DxfAt): readonly Pair[] => [
  [first, number(right)],
  [first + 10, number(up)],
  [first + 20, '0'],
];
const flat = (first: number, [right, up]: DxfAt): readonly Pair[] => [
  [first, number(right)],
  [first + 10, number(up)],
];

const table = (name: string, rows: readonly (readonly Pair[])[]): readonly Pair[] => [
  ...([
    [0, 'TABLE'],
    [2, name],
    [70, rows.length],
  ] as const),
  ...rows.flatMap((row) => [[0, name] as const, ...row]),
  [0, 'ENDTAB'],
];

const section = (name: string, body: readonly Pair[]): readonly Pair[] => [
  ...([
    [0, 'SECTION'],
    [2, name],
  ] as const),
  ...body,
  [0, 'ENDSEC'],
];

function boxAround(boxes: readonly DxfBox[]): DxfBox {
  if (boxes.length === 0) return { least: [0, 0], most: [1, 1] };
  const [least, most] = [boxes.map((box) => box.least), boxes.map((box) => box.most)];
  return {
    least: [Math.min(...least.map(([x]) => x)), Math.min(...least.map(([, y]) => y))],
    most: [Math.max(...most.map(([x]) => x)), Math.max(...most.map(([, y]) => y))],
  };
}

/** What the screen of the CAD program shows first: the whole of the drawing. */
function firstLook({ least, most }: DxfBox): readonly Pair[] {
  const [wide, high] = [most[0] - least[0], most[1] - least[1]];
  return [
    ...([
      [2, '*ACTIVE'],
      [70, 0],
    ] as const),
    ...flat(10, [0, 0]),
    ...flat(11, [1, 1]),
    ...flat(12, [least[0] + wide / 2, least[1] + high / 2]),
    ...flat(13, [0, 0]),
    ...flat(14, [1, 1]),
    ...flat(15, [1, 1]),
    ...at(16, [0, 0]).slice(0, 2),
    [36, '1'],
    ...at(17, [0, 0]),
    ...([
      [40, number(high * ROOM)],
      [41, number(Math.max(1, wide / high))],
      [42, 50],
    ] as const),
    ...([
      [43, 0],
      [44, 0],
      [50, 0],
      [51, 0],
      [71, 0],
      [72, ROUNDNESS],
      [73, 1],
    ] as const),
    ...([
      [74, 1],
      [75, 0],
      [76, 0],
      [77, 0],
      [78, 0],
    ] as const),
  ];
}

function headOf({
  layers,
  dashes,
  boxes,
}: {
  readonly layers: readonly string[];
  /** The dashed lines of the file: so much of each, then so much without. */
  readonly dashes: readonly (readonly number[])[];
  /** What its drawing takes, for the first look at it. */
  readonly boxes: readonly DxfBox[];
}): readonly Pair[] {
  const box = boxAround(boxes);
  const whole: readonly Pair[] = [
    [2, 'CONTINUOUS'],
    [70, 0],
    [3, 'Solid line'],
    [72, ALIGNED],
    [73, 0],
    [40, 0],
  ];
  const dashed = dashes.map((parts, i): readonly Pair[] => [
    ...([
      [2, dashOf(i)],
      [70, 0],
      [3, 'Dashed __ __ __'],
      [72, ALIGNED],
      [73, parts.length],
    ] as const),
    [40, number(parts.reduce((sum, part) => sum + part, 0))],
    ...parts.map((part, at) => [49, number(at % 2 === 0 ? part : -part)] as const),
  ]);
  const styles = (Object.keys(FONTS) as DxfFont[]).map((font): readonly Pair[] => [
    ...([
      [2, styleOf(font)],
      [70, 0],
      [40, 0],
      [41, 1],
      [50, 0],
      [71, 0],
      [42, 1],
    ] as const),
    ...([
      [3, FONTS[font]],
      [4, ''],
    ] as const),
  ]);
  return [
    ...section('HEADER', [
      ...([[9, '$ACADVER'], [1, VERSION], [9, '$INSBASE'], ...at(10, [0, 0])] as const),
      ...([[9, '$EXTMIN'], ...at(10, box.least), [9, '$EXTMAX'], ...at(10, box.most)] as const),
      ...([
        [9, '$LTSCALE'],
        [40, 1],
        [9, '$LUNITS'],
        [70, 2],
        [9, '$LUPREC'],
        [70, 3],
      ] as const),
    ]),
    ...section('TABLES', [
      ...table('VPORT', [firstLook(box)]),
      ...table('LTYPE', [whole, ...dashed]),
      ...table(
        'LAYER',
        ['0', ...layers].map(
          (name) =>
            [
              [2, name],
              [70, 0],
              [62, 7],
              [6, 'CONTINUOUS'],
            ] as const,
        ),
      ),
      ...table('STYLE', styles),
    ]),
    ...([
      [0, 'SECTION'],
      [2, 'ENTITIES'],
    ] as const),
  ];
}

/** A new file with its layers and its kinds of line, to draw on. */
export function dxfFile(head: Parameters<typeof headOf>[0]): DxfFile {
  const lines: string[] = [];
  const put = (pairs: readonly Pair[]) => {
    for (const [code, value] of pairs) lines.push(String(code), String(value));
  };
  const on = (kind: string, { layer, colour }: DxfLook): readonly Pair[] => [
    [0, kind],
    [8, layer],
    [62, colour],
  ];
  put(headOf(head));
  return {
    line: ({ dash, ...look }, ways, closed) => {
      const [from, to] = ways;
      if (from === undefined || to === undefined) return;
      const kind: readonly Pair[] = dash === null ? [] : [[6, dashOf(dash)]];
      if (ways.length === 2) {
        put([...on('LINE', look), ...kind, ...at(10, from), ...at(11, to)]);
        return;
      }
      put([...on('POLYLINE', look), ...kind, [66, 1], ...at(10, [0, 0]), [70, closed ? 1 : 0]]);
      for (const way of ways) put([...on('VERTEX', look), ...at(10, way)]);
      put(on('SEQEND', look));
    },
    round: (look, middle, r) => put([...on('CIRCLE', look), ...at(10, middle), [40, number(r)]]),
    words: (look, { at: place, text, high, turnDeg, from, font }) => {
      const said = written(text);
      if (said.trim() === '') return;
      put([...on('TEXT', look), ...at(10, place), [40, number(high)], [1, said]]);
      put([
        [50, number(turnDeg)],
        [7, styleOf(font)],
        [72, FROM[from]],
      ]);
      if (from !== 'start') put(at(11, place));
    },
    text: () => {
      put([
        [0, 'ENDSEC'],
        [0, 'EOF'],
      ]);
      return `${lines.join('\r\n')}\r\n`;
    },
  };
}
