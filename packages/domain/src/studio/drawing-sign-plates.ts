import { sizeWithin } from './drawing-letters';
import type { DrawingInk, DrawingMark } from './drawing-marks';
import { linesDrawn, type Room, roundedBox, wordsAmid } from './drawing-pen';
import { PLATE_LINE, plateDrawn, shockSign, skullSign, solarSign } from './drawing-sign-shapes';

/** The plates of a site as they are made: a coloured one with three lines, and the danger plate of the standard. */

export interface BandPlate {
  readonly ink: Extract<DrawingInk, 'warn' | 'act' | 'sun' | 'safe'>;
  readonly head: string;
  readonly name: string;
  readonly says: string;
  /** Beside its words: the triangle in the head, or the ring of the panels under it. */
  readonly sign?: 'shock' | 'solar';
}

/** The height for which the letters below are. */
const HIGH = 46;
const HEAD = 15 / HIGH;

/** Its three lines, each as large as the plate has room for. */
export function bandPlate({ ink, head, name, says, sign }: BandPlate, room: Room) {
  const { x, y, w, h } = room;
  const k = Math.min(1, h / HIGH);
  const band = h * HEAD;
  const shock = sign === 'shock' ? 13 * k : 0;
  const ring = sign === 'solar' ? 12 * k : 0;
  const left = ring === 0 ? x : x + ring * 2 + 5;
  const wide = x + w - left;
  const amid = left + wide / 2;
  const headed = shock === 0 ? 0 : shock + 6;
  const under = h - band;
  const line = (
    text: string,
    down: number,
    size: number,
    look: { bold?: true; ink?: DrawingInk },
  ) => wordsAmid(text, [amid, y + band + under * down], sizeWithin(text, size * k, wide - 8), look);
  return [
    ...plateDrawn(ink, room, band),
    ...(shock === 0 ? [] : shockSign([x + 4 + shock / 2, y + band / 2], shock)),
    ...(ring === 0 ? [] : solarSign([x + 4 + ring, y + band + under / 2], ring)),
    wordsAmid(head, [x + (w + headed) / 2, y + band / 2], sizeWithin(head, 8 * k, w - headed - 8), {
      ink: 'paper',
      bold: true,
    }),
    line(name, 0.36, 7.6, { bold: true }),
    line(says, 0.68, 5.4, { ink: 'soft' }),
  ];
}

export interface DangerPlate {
  /** The words for danger of the country, on one line. */
  readonly head: string;
  /** The same word in the language of the place; `null`: nobody knows it, and the plate keeps its room. */
  readonly local: string | null;
  /** The language of the place is one of the head's. */
  readonly said: boolean;
  /** In the room that is kept. */
  readonly addWord: string;
  /** `null`: not known. */
  readonly volts: string | null;
  readonly unit: string;
  readonly skull: boolean;
}

/** Its width over its height, by the standard. */
export const DANGER_WIDE = 4 / 3;

/** The danger plate: red on white, the volts at the left of the skull and their unit at its right. */
export function dangerPlate(
  { head, local, said, addWord, volts, unit, skull }: DangerPlate,
  room: Room,
): readonly DrawingMark[] {
  const { x, y, w, h } = room;
  const amid = x + w / 2;
  const row = y + h * (said ? 0.62 : 0.5);
  const sign = h * (said ? 0.48 : 0.4);
  // What the sign leaves at each side, for the volts and for their unit.
  const side = w / 2 - (skull ? sign / 2 : h * 0.2) - 5;
  const inside = w - 8;
  const red = (text: string, right: number, down: number, size: number, wide: number) =>
    wordsAmid(text, [right, down], sizeWithin(text, size, wide), { ink: 'warn', bold: true });
  const foot: Room = { x: x + w * 0.14, y: y + h * 0.76, w: w * 0.72, h: h * 0.17 };
  const kept = said
    ? []
    : local === null
      ? [
          linesDrawn(
            'soft',
            0.25,
            [
              [
                [foot.x, foot.y],
                [foot.x + foot.w, foot.y],
                [foot.x + foot.w, foot.y + foot.h],
                [foot.x, foot.y + foot.h],
                [foot.x, foot.y],
              ],
            ],
            true,
          ),
          wordsAmid(addWord, [amid, foot.y + foot.h / 2], sizeWithin(addWord, 3.2, foot.w - 3), {
            ink: 'soft',
          }),
        ]
      : [red(local, amid, y + h * 0.845, h * 0.2, inside)];
  return [
    roundedBox({ ink: 'warn', fill: 'paper', wide: PLATE_LINE }, room, 3),
    red(head, amid, y + h * 0.16, h * 0.2, inside),
    ...(volts === null ? [] : [red(volts, x + 3 + side / 2, row, h * 0.2, side)]),
    red(unit, x + w - 3 - side / 2, row, h * 0.13, side),
    ...(skull ? skullSign([amid, row - h * 0.02], sign, 'warn') : shockSign([amid, row], h * 0.34)),
    ...kept,
  ];
}
