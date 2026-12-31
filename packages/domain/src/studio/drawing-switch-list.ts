import { DRAWING_BODY } from './drawing-frame';
import { linesWithin, sizeWithin } from './drawing-letters';
import type { DrawingMark, Spot } from './drawing-marks';
import {
  linesDrawn,
  type Room,
  roundDrawn,
  roundedCorners,
  shapesDrawn,
  wordsAmid,
  wordsDrawn,
} from './drawing-pen';
import type { PlanAsk } from './drawing-plan';
import type { WiringPlaces } from './drawing-read';
import type { ShutdownStep } from './drawing-safety-words';
import { solarSign } from './drawing-sign-shapes';
import { powerSaid } from './drawing-system';
import type { DrawingWords } from './drawing-words';
import type { DesignMount } from './vocabulary';
import type { WiredAsk, WiringParts } from './wiring-parts';
import { dcWaysMissing, otherSupplies, sendsDc, staysLive } from './wiring-shutdown';

/** The head and the list of the plan at the main switch. */

export interface SwitchPlanAsk {
  readonly wired: WiredAsk;
  readonly parts: WiringParts;
  readonly places: WiringPlaces;
  readonly plan: PlanAsk;
  readonly upDeg: number;
  readonly mount: DesignMount;
}

/** A4, lying, in the middle of the body. */
export const SWITCH_PAPER: Room = {
  x: DRAWING_BODY.x + (DRAWING_BODY.w - 297) / 2,
  y: DRAWING_BODY.y + 20,
  w: 297,
  h: 210,
};
export const SWITCH_HEAD_H = 24;
export const SWITCH_PAD = 8;
const LIST_W = 98;
export const SWITCH_LIST: Room = {
  x: SWITCH_PAPER.x + SWITCH_PAPER.w - LIST_W - SWITCH_PAD,
  y: SWITCH_PAPER.y + SWITCH_HEAD_H + SWITCH_PAD,
  w: LIST_W,
  h: SWITCH_PAPER.h - SWITCH_HEAD_H - SWITCH_PAD * 2,
};
/** How far a disc with a number goes round its middle. */
export const DISC = 4;
/** The panels' cables, as the list and the plan draw them. */
export const CABLE_WIDE = 0.8;

export const discDrawn = (at: Spot, number: number, r = DISC): readonly DrawingMark[] => [
  roundDrawn({ ink: 'paper', fill: 'act', wide: 0.5 }, at, r),
  wordsAmid(`${number}`, at, r * 1.35, { ink: 'paper', bold: true }),
];

const LETTERS = 5.6;
const LINE = 7;
const BETWEEN = 4.5;
/** The arrow to the north stands under the list. */
const NORTH_H = 26;

/** What still has power after the last step; `line`: the plan shows it as a line. */
function livesOn({ wired }: SwitchPlanAsk, away: readonly number[], words: DrawingWords) {
  const { switchOff, signs } = words.electric.safety;
  const cables = sendsDc(wired);
  const missing = dcWaysMissing(wired);
  return [
    ...(cables ? [{ text: signs.plan.dc, line: true }] : []),
    ...(!cables && staysLive(wired) ? [{ text: switchOff.still(true), line: false }] : []),
    ...(otherSupplies(wired).battery ? [{ text: signs.plan.ownBattery, line: false }] : []),
    ...(away.length === 0 && missing === 0
      ? []
      : [{ text: signs.plan.missing(away, missing), line: false }]),
  ];
}

/** Before a row: the number of its step, the red line of the plan, or a red spot. */
function signOf(number: number | null, line: boolean, middle: number): readonly DrawingMark[] {
  const { x } = SWITCH_LIST;
  if (number !== null) return discDrawn([x + DISC, middle], number);
  if (!line) return [roundDrawn({ ink: 'warn', fill: 'warn', wide: 0 }, [x + DISC, middle], 1.4)];
  const ends: readonly Spot[] = [
    [x, middle],
    [x + DISC * 2, middle],
  ];
  return [linesDrawn('warn', CABLE_WIDE * 1.6, [ends])];
}

/** The steps in letters that a person reads from a step away, and what still has power after them. */
export function switchList(
  ask: SwitchPlanAsk,
  steps: readonly ShutdownStep[],
  /** The numbers of the steps whose places the plan does not all show. */
  away: readonly number[],
  words: DrawingWords,
): readonly DrawingMark[] {
  const { switchOff, signs } = words.electric.safety;
  const { x, y, w, h } = SWITCH_LIST;
  const indent = DISC * 2 + 4;
  const rows = [
    ...steps.map((step, i) => ({
      number: i + 1,
      text: switchOff.step(step),
      ink: 'ink' as const,
      line: false,
    })),
    ...livesOn(ask, away, words).map((row) => ({ ...row, number: null, ink: 'warn' as const })),
  ].map((row) => ({ ...row, lines: linesWithin(row.text, LETTERS, w - indent) }));
  const needs = rows.reduce((sum, { lines }) => sum + lines.length * LINE + BETWEEN, 0);
  const k = Math.min(1, (h - 16 - NORTH_H) / needs);
  let top = y + 16;
  return [
    wordsDrawn(signs.plan.off, [x, y + 6], sizeWithin(signs.plan.off, 8, w), { bold: true }),
    ...rows.flatMap(({ number, lines, ink, line: red }) => {
      const base = top + LETTERS * k * 0.71;
      top += (lines.length * LINE + BETWEEN) * k;
      return [
        ...signOf(number, red, base - LETTERS * k * 0.35),
        ...lines.map((line, i) =>
          wordsDrawn(line, [x + indent, base + i * LINE * k], LETTERS * k, { ink }),
        ),
      ];
    }),
  ];
}

/** The head of the sheet, in the words of the plate at the gate. */
export function switchHead(ask: SwitchPlanAsk, words: DrawingWords): readonly DrawingMark[] {
  const { battery, grid } = otherSupplies(ask.wired);
  const said = words.electric.safety.signs.solar({
    ...{ ground: ask.mount === 'ground', power: powerSaid(ask.plan.document, words) },
    ...{ battery, meter: grid },
  });
  const middle = SWITCH_PAPER.y + SWITCH_HEAD_H / 2;
  const left = SWITCH_PAPER.x + SWITCH_PAD + 22;
  return [
    shapesDrawn({ ink: 'safe', fill: 'safe', wide: 0 }, [
      roundedCorners({ ...SWITCH_PAPER, h: SWITCH_HEAD_H }, 4, 'square'),
    ]),
    ...solarSign([SWITCH_PAPER.x + SWITCH_PAD + 8, middle], 9.5),
    wordsAmid(said.head, [left, middle], sizeWithin(said.head, 12, 130), {
      ...{ ink: 'paper', from: 'start', bold: true },
    }),
    wordsAmid(
      said.name,
      [SWITCH_PAPER.x + SWITCH_PAPER.w - SWITCH_PAD, middle],
      sizeWithin(said.name, 7, 110),
      {
        ...{ ink: 'paper', from: 'end' },
      },
    ),
    linesDrawn('ink', 0.5, [
      [...roundedCorners(SWITCH_PAPER, 4), [SWITCH_PAPER.x, SWITCH_PAPER.y + 4]],
    ]),
  ];
}
