import type { Spot } from './drawing-marks';
import { boxDrawn, linesDrawn, marksOf, wordsDrawn } from './drawing-pen';
import type { Block } from './drawing-tables';
import type { DrawingWords } from './drawing-words';

/** Who checks the diagram on paper, each with a name, a sign and a day. */

export const SIGNS_H = 37;
const HEAD_H = 7;
const LINE_H = 6.6;
const PAD = 2.5;

export function signsBlock({ electric }: DrawingWords): Block {
  const { title, who, lines } = electric.lists.signs;
  return {
    h: SIGNS_H,
    at: ({ x, y, w }) => {
      const wide = w / who.length;
      const box = { y: y + HEAD_H, w: wide, h: SIGNS_H - HEAD_H };
      return marksOf('table', [
        wordsDrawn(title, [x, y + 4], 4.2, { bold: true }),
        ...who.flatMap((person, i) => {
          const from = x + i * wide;
          return [
            boxDrawn({ ink: 'ink', wide: 0.3 }, { ...box, x: from }),
            wordsDrawn(person, [from + PAD, box.y + 5.6], 3.8, { bold: true }),
            ...lines.flatMap((name, at) => {
              const base = box.y + 13 + at * LINE_H;
              const ends: readonly Spot[] = [
                [from + 11.5, base + 0.4],
                [from + wide - PAD, base + 0.4],
              ];
              return [
                wordsDrawn(name, [from + PAD, base], 3.2, { ink: 'soft' }),
                linesDrawn('thin', 0.15, [ends]),
              ];
            }),
          ];
        }),
      ]);
    },
  };
}
