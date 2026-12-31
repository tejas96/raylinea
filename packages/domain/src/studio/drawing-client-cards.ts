import { batteryRunsOf, type ClientAsk } from './drawing-client-plant';
import { DRAWING_BODY } from './drawing-frame';
import { linesWithin, sizeWithin } from './drawing-letters';
import type { SheetMark } from './drawing-marks';
import { marksOf, type Room, roundedBox, wordsDrawn } from './drawing-pen';
import type { ClientPlant } from './drawing-safety-words';
import type { DrawingWords } from './drawing-words';
import { shutdownOf, staysLive } from './wiring-shutdown';

/** The three cards of the customer's page: to switch the solar off, no grid or no sun, and to clean the panels. */

const APART = 6;
const PAD = 7;
const TITLE_H = 13;
const LETTERS = 4.6;
/** From one sentence to the next, and between the lines of one. */
const STEP = 8.4;
const LINE = 6.2;
const FOOT = 5;
const LEAST_H = 66;
/** The number of a step stands before its words. */
const NUMBER_W = 5.5;

interface Sentence {
  readonly number: string | null;
  readonly lines: readonly string[];
}

interface Card {
  readonly title: string;
  readonly sentences: readonly Sentence[];
}

function cardsOf(ask: ClientAsk, plant: ClientPlant, wide: number, words: DrawingWords): Card[] {
  const { wired, parts } = ask;
  const { client, switchOff } = words.electric.safety;
  const said = (text: string): Sentence => ({
    number: null,
    lines: linesWithin(text, LETTERS, wide),
  });
  const steps = shutdownOf(wired, parts);
  return [
    {
      title: client.offTitle,
      sentences: [
        ...steps.map((step, i) => ({
          number: `${i + 1}.`,
          lines: linesWithin(switchOff.step(step), LETTERS, wide - NUMBER_W),
        })),
        said(switchOff.still(staysLive(wired))),
      ],
    },
    {
      title: client.darkTitle(plant.grid),
      sentences: client.dark(plant, batteryRunsOf(ask)).map(said),
    },
    { title: client.cleanTitle, sentences: client.clean.map(said) },
  ];
}

const highOf = ({ sentences }: Card): number =>
  sentences.reduce((sum, { lines }) => sum + STEP + (lines.length - 1) * LINE, 0);

export function clientCards(
  ask: ClientAsk,
  plant: ClientPlant,
  { x, y, w }: Pick<Room, 'x' | 'y' | 'w'>,
  words: DrawingWords,
): readonly SheetMark[] {
  const wide = (w - APART * 2) / 3;
  const cards = cardsOf(ask, plant, wide - PAD * 2, words);
  const room = DRAWING_BODY.y + DRAWING_BODY.h - FOOT - y;
  const needs = Math.max(...cards.map(highOf));
  // More steps than the sheet has room for: all three cards are written closer.
  const times = Math.min(1, (room - TITLE_H - FOOT) / needs);
  const h = Math.max(LEAST_H, TITLE_H + needs * times + FOOT);
  const letters = LETTERS * Math.min(1, times * 1.1);
  return cards.flatMap(({ title, sentences }, i) => {
    const left = x + i * (wide + APART);
    const inside = left + PAD;
    let base = y + TITLE_H + STEP * times;
    return marksOf('note', [
      roundedBox({ ink: 'thin', fill: 'floor', wide: 0.3 }, { x: left, y, w: wide, h }, 3),
      wordsDrawn(title, [inside, y + 11.5], sizeWithin(title, 6, wide - PAD * 2), { bold: true }),
      ...sentences.flatMap(({ number, lines }) => {
        const from = base;
        base += (STEP + (lines.length - 1) * LINE) * times;
        const indent = number === null ? 0 : NUMBER_W;
        return [
          ...(number === null ? [] : [wordsDrawn(number, [inside, from], letters)]),
          ...lines.map((line, nth) =>
            wordsDrawn(line, [inside + indent, from + nth * LINE * times], letters),
          ),
        ];
      }),
    ]);
  });
}
