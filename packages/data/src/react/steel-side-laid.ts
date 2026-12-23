import { cutsBox, type ScreenBox, type ScreenPoint } from '@raylinea/domain';

/**
 * Where the words of the Height sheet's side view stand, in the drawing's own
 * units: each at the nearest place by its own point that is inside the view and clear of every line of
 * the drawing — the floor, the legs, the panels' edge, the size lines and their ticks, the cut's
 * slashes — and of every word laid before it. A word with no such place is left out: the drawing never
 * writes over a line.
 */

/** A word's room in the view: a figure's width at the caption's size, and a line's height. */
const WORD = { char: 6.6, line: 14 } as const;
/** A word keeps this far off a line: half the widest line, and a hair more. */
const OFF_LINE = 2.5;
/** How far a word may move from its point, in half lines either way, the nearest first. */
const REACH = 4;
const STEPS = [0, ...Array.from({ length: REACH }, (_, k) => [k + 1, -(k + 1)]).flat()];

/** Which end of a word stands on its point. */
export type SteelSideAnchor = 'start' | 'middle' | 'end';

/** A line of the drawing, in the view's units: what it draws, end to end. */
export interface SteelSideLine {
  readonly kind: 'floor' | 'leg' | 'panel' | 'dim' | 'cut';
  readonly a: ScreenPoint;
  readonly b: ScreenPoint;
}

/** A word on the drawing: where it stands and which of its ends is there. */
export interface SteelSideWord {
  readonly x: number;
  readonly y: number;
  readonly anchor: SteelSideAnchor;
  readonly text: string;
}

/** A word to lay: its own place, the other side of its line it may take, and how far up and down it may move. */
export interface SteelSideAsk {
  readonly text: string;
  readonly at: Omit<SteelSideWord, 'text'>;
  readonly other?: Omit<SteelSideWord, 'text' | 'y'>;
  /** The highest and the lowest it may stand, in the view's units; its own height alone with none. */
  readonly span?: readonly [number, number];
}

const wordBox = (word: SteelSideWord): ScreenBox => {
  const w = word.text.length * WORD.char;
  const x = word.anchor === 'end' ? word.x - w : word.anchor === 'middle' ? word.x - w / 2 : word.x;
  return { x, y: word.y - WORD.line / 2, w, h: WORD.line };
};

const meets = (p: ScreenBox, q: ScreenBox) =>
  p.x < q.x + q.w && q.x < p.x + p.w && p.y < q.y + q.h && q.y < p.y + p.h;

const grown = (box: ScreenBox, by: number): ScreenBox => ({
  x: box.x - by,
  y: box.y - by,
  w: box.w + by * 2,
  h: box.h + by * 2,
});

/** The places a word tries, the nearest its point first: its own side, then its line's other side. */
function spotsOf(ask: SteelSideAsk): SteelSideWord[] {
  const [top, low] = ask.span ?? [ask.at.y, ask.at.y];
  const sides = ask.other === undefined ? [ask.at] : [ask.at, ask.other];
  return STEPS.flatMap((step) => {
    const y = ask.at.y + (step * WORD.line) / 2;
    if (y < top || y > low) return [];
    return sides.map((side) => ({ x: side.x, y, anchor: side.anchor, text: ask.text }));
  });
}

/** Each word at its first free place, in the order asked; one with none is left out. */
export function steelSideLaid(
  asks: readonly SteelSideAsk[],
  lines: readonly SteelSideLine[],
  view: { readonly w: number; readonly h: number },
): readonly SteelSideWord[] {
  const placed: ScreenBox[] = [];
  const words: SteelSideWord[] = [];
  for (const ask of asks) {
    const word = spotsOf(ask).find((spot) => {
      const box = wordBox(spot);
      const off = grown(box, OFF_LINE);
      return (
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.w <= view.w &&
        box.y + box.h <= view.h &&
        !placed.some((other) => meets(other, box)) &&
        !lines.some((line) => cutsBox(off, line.a, line.b))
      );
    });
    if (word === undefined) continue;
    placed.push(wordBox(word));
    words.push(word);
  }
  return words;
}
