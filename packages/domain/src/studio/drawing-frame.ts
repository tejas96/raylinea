import { linesWithin, sizeWithin, wordsWide } from './drawing-letters';
import type { DrawingMark, DrawingPage, Spot } from './drawing-marks';
import {
  boxDrawn,
  linesDrawn,
  type Room,
  type WordsLook,
  wordsAmid,
  wordsDrawn,
} from './drawing-pen';
import type { DrawingHeadSaid, FrameName, SignLine } from './drawing-words';

/** The frame that each sheet has: its zones, its title block, and the rooms it leaves for the drawing. */

const EDGE: Room = { x: 20, y: 10, w: 390, h: 277 };
const BLOCK_H = 30;
const HALF_H = BLOCK_H / 2;
const COLUMN_W = 84;
const BLOCK_Y = EDGE.y + EDGE.h - BLOCK_H;

/** What a sheet draws in, and the column of tables beside it. */
export const DRAWING_BODY: Room = {
  ...{ x: EDGE.x, y: EDGE.y, w: EDGE.w - COLUMN_W, h: EDGE.h - BLOCK_H },
};
export const DRAWING_COLUMN: Room = {
  ...{ x: EDGE.x + DRAWING_BODY.w, y: EDGE.y, w: COLUMN_W, h: DRAWING_BODY.h },
};
/** Both together, for a sheet of tables alone. */
export const DRAWING_WHOLE: Room = { ...EDGE, h: DRAWING_BODY.h };
/** Where the company's logo stands. */
const LOGO: Room = { x: EDGE.x + 3, y: BLOCK_Y + 6, w: 18, h: 18 };

export interface DrawingHead extends Omit<DrawingHeadSaid, 'approved' | 'stage'> {
  /** Of this sheet; `null`: not read yet. */
  readonly approved: readonly SignLine[] | null;
  readonly scale: string;
  readonly title: string;
  /** That nothing is measured on the paper. */
  readonly warns: string;
  readonly status: string;
  readonly code: DrawingPage['code'];
  readonly sheet: string;
  readonly madeWith: string;
  /** What a cell says that has nothing to say. */
  readonly none: string;
  readonly names: Readonly<Record<FrameName, string>>;
}

const THICK = 0.8;
const LINE = 0.35;
const THIN = 0.15;
const SMALL = 2.9;
const VALUE = 4.2;
const PAD = 2;

const ZONES = 8;
const ZONE_LETTERS = 'ABCDEF';

/** The numbers and letters round the frame, by which a person says where to look. */
function zones(): readonly DrawingMark[] {
  const wide = EDGE.w / ZONES;
  const deep = EDGE.h / ZONE_LETTERS.length;
  const TICK = 4;
  const ticks: (readonly Spot[])[] = [];
  const marks: DrawingMark[] = [];
  for (let i = 0; i < ZONES; i++) {
    const x = EDGE.x + i * wide;
    if (i > 0) {
      ticks.push([
        [x, EDGE.y - TICK],
        [x, EDGE.y],
      ]);
    }
    marks.push(wordsAmid(String(i + 1), [x + wide / 2, EDGE.y - TICK + 1], SMALL, SOFT));
  }
  [...ZONE_LETTERS].forEach((letter, i) => {
    const y = EDGE.y + i * deep;
    if (i > 0) {
      ticks.push([
        [EDGE.x - TICK - 1, y],
        [EDGE.x, y],
      ]);
    }
    marks.push(wordsAmid(letter, [EDGE.x - TICK, y + deep / 2], SMALL, SOFT));
  });
  return [linesDrawn('soft', THIN, ticks), ...marks];
}
const SOFT: WordsLook = { ink: 'soft' };
/** A value that would need smaller letters than these stands on two lines. */
const SPLIT = 3.4;

/** One cell: its small name at the top, its value under it. */
function cell(
  name: string,
  value: string,
  { x, y, w, h }: Room,
  look: WordsLook & { readonly size?: number } = {},
): readonly DrawingMark[] {
  const { size = VALUE, ...words } = look;
  const room = w - PAD * 2;
  const style: WordsLook = { bold: true, ...words };
  const alone = sizeWithin(value, size, room);
  const [first = '', second = ''] = alone < SPLIT ? linesWithin(value, SPLIT, room, 2) : [];
  return [
    boxDrawn({ ink: 'ink', wide: LINE }, { x, y, w, h }),
    wordsDrawn(name, [x + PAD, y + 4], sizeWithin(name, SMALL, room), SOFT),
    ...(second === ''
      ? [wordsDrawn(value, [x + PAD, y + h - 3.4], alone, style)]
      : [
          wordsDrawn(first, [x + PAD, y + h - 6.2], sizeWithin(first, SPLIT, room), style),
          wordsDrawn(second, [x + PAD, y + h - 2.2], sizeWithin(second, SPLIT, room), style),
        ]),
  ];
}

/** Whose paper it is: the name on two lines at most, then the address. */
function company(head: DrawingHead, room: Room): readonly DrawingMark[] {
  const { name, address, letters } = head.company ?? {
    name: head.none,
    address: null,
    letters: null,
  };
  const x = LOGO.x + LOGO.w + 2;
  const wide = room.x + room.w - PAD - x;
  const names = linesWithin(name, VALUE, wide, 2);
  // An address is read whole: past three lines the last takes all the rest, in smaller letters.
  const where = address === null ? [] : linesWithin(address, SMALL, wide, 3);
  const lines = [
    ...names.map((text) => ({ text, size: sizeWithin(text, VALUE, wide), look: { bold: true } })),
    ...where.map((text) => ({ text, size: sizeWithin(text, SMALL, wide), look: SOFT })),
  ] as const;
  const STEP = 4.7;
  const top = room.y + (room.h - lines.length * STEP) / 2 + 3.6;
  return [
    boxDrawn({ ink: 'ink', wide: LINE }, room),
    ...(letters === null
      ? []
      : [{ is: 'logo', letters, at: [LOGO.x, LOGO.y], wide: LOGO.w, high: LOGO.h } as const]),
    ...lines.map(({ text, size, look }, i) =>
      wordsDrawn(text, [x, top + i * STEP], size, look as WordsLook),
    ),
  ];
}

/** Who signed it: each on a line of its own. */
function approved(head: DrawingHead, room: Room): readonly DrawingMark[] {
  const { x, y, w, h } = room;
  const wide = w - PAD * 2;
  const lines = head.approved ?? [{ text: head.none, counts: true }];
  // Three lines still leave the cell its name.
  const many = lines.length > 2;
  const step = many ? (h - 5.4) / lines.length : 4.1;
  const most = many ? step * 0.9 : lines.length === 1 ? 5.4 : 3.3;
  return [
    boxDrawn({ ink: 'ink', wide: LINE }, room),
    wordsDrawn(head.names.approved, [x + PAD, y + 4], SMALL, SOFT),
    ...lines.map(({ text, counts }, i) => {
      const size = sizeWithin(text, most, wide, { serif: true });
      return wordsDrawn(
        text,
        [x + PAD, y + h - (many ? 1.9 : 2.6) - (lines.length - 1 - i) * step],
        size,
        {
          ...{ serif: true, ink: counts ? 'ink' : 'warn' },
        },
      );
    }),
  ];
}

/** The frame and its title block. */
export function drawingFrame(head: DrawingHead): readonly DrawingMark[] {
  const { names } = head;
  const low = BLOCK_Y + HALF_H;
  const at = (x: number, y: number, w: number, h = HALF_H): Room => ({ x: EDGE.x + x, y, w, h });
  const title = at(220, BLOCK_Y, 92, BLOCK_H);
  const wide = title.w - PAD * 2;
  const made = wordsWide(head.madeWith, SMALL);
  return [
    ...zones(),
    boxDrawn({ ink: 'ink', wide: THICK }, EDGE),
    linesDrawn('ink', THICK, [
      [
        [EDGE.x, BLOCK_Y],
        [EDGE.x + EDGE.w, BLOCK_Y],
      ],
    ]),
    ...company(head, at(0, BLOCK_Y, 66, BLOCK_H)),
    ...cell(names.project, head.project, at(66, BLOCK_Y, 60)),
    ...cell(names.site, head.site, at(126, BLOCK_Y, 60)),
    ...cell(names.scale, head.scale, at(186, BLOCK_Y, 34)),
    ...cell(names.drawn, head.drawn, at(66, low, 62)),
    ...approved(head, at(128, low, 92)),
    boxDrawn({ ink: 'ink', wide: LINE }, title),
    wordsDrawn(names.drawing, [title.x + PAD, title.y + 4], SMALL, SOFT),
    wordsDrawn(
      head.title,
      [title.x + PAD, title.y + 17],
      sizeWithin(head.title, 9, wide, { serif: true }),
      { serif: true },
    ),
    wordsDrawn(
      head.warns,
      [title.x + PAD, title.y + 26],
      sizeWithin(head.warns, SMALL, wide),
      SOFT,
    ),
    ...cell(names.status, head.status, at(312, BLOCK_Y, 30)),
    ...cell(names.number, head.code, at(342, BLOCK_Y, 48), { size: 7 }),
    ...cell(names.date, head.date, at(312, low, 30)),
    ...cell(names.version, head.version, at(342, low, 24)),
    ...cell(names.sheet, head.sheet, at(366, low, 24)),
    wordsDrawn(head.madeWith, [EDGE.x + EDGE.w - made, EDGE.y + EDGE.h + 5.2], SMALL, SOFT),
  ];
}
