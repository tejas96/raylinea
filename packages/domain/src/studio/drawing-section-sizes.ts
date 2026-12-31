import { FIRST, lengthDrawn, NEXT } from './drawing-ga-views';
import { wordsWide } from './drawing-letters';
import type { DrawingMark, Spot } from './drawing-marks';
import { wordsAmid } from './drawing-pen';
import type { SectionPlace } from './drawing-section-break';
import type { SectionSeen } from './drawing-section-seen';
import { gapsDrawn } from './drawing-size-lines';
import { leadersDrawn } from './drawing-sizes';
import type { DrawingWords } from './drawing-words';

/** The lengths of a section, under each roof and along the ground, and the heights at its left edge. */

/** Less than this under a roof has no room for a line of lengths. */
const UNDER_ROOF = 14;
const UNDER = 7.5;
const LANE = 8;

/** The lengths under each roof, and the house along the ground: how far down they reach. */
export function lengthsDrawn(
  { lengths, along }: Pick<SectionSeen, 'lengths' | 'along'>,
  { spot, k }: SectionPlace,
  words: DrawingWords,
): { readonly marks: readonly DrawingMark[]; readonly lanes: number } {
  const { length, steel } = words;
  const onX = (right: number) => spot({ right, up: 0 })[0];
  const ground = spot({ right: 0, up: 0 })[1];
  let lanes = 0;
  const chain = (ends: readonly number[], y: number, from: number): readonly DrawingMark[] => {
    const [first, last] = [ends[0] ?? 0, ends.at(-1) ?? 0];
    const gaps = gapsDrawn(ends, {
      ...{ says: length, span: steel.span },
      at: (at) => [onX(at), y],
      ...{ words: [onX(first) + 1, y - 1], wide: (last - first) * k },
    });
    // Too many for a number each: a line down from every one of them says nothing.
    const led = gaps.every(({ is }) => is === 'words') ? [first, last] : ends;
    return [
      leadersDrawn(
        led.map((at): readonly [Spot, Spot] => [
          [onX(at), from],
          [onX(at), y],
        ]),
      ),
      ...gaps,
    ];
  };
  const lane = () => {
    lanes += 1;
    return ground + LANE * lanes;
  };
  const under = lengths.flatMap(({ upM, footM, ends }) => {
    const [roof, foot] = [upM, footM].map((up) => spot({ right: 0, up })[1]) as [number, number];
    return chain(ends, foot - roof >= UNDER_ROOF ? roof + UNDER : lane(), roof);
  });
  const whole = along.length < 2 ? [] : chain(along, lane(), ground);
  return { marks: [...under, ...whole], lanes };
}

/** A wall this near the end of the house stands at its edge. */
const EDGE_M = 0.6;
/** A roof lower than this is the ground. */
export const LOW_M = 0.3;

/** At the left: how high the first roof stands, and the wall at its edge. */
export function edgeHeights(
  { house, along }: SectionSeen,
  { spot }: SectionPlace,
  { length }: DrawingWords,
): readonly DrawingMark[] {
  const from = along[0];
  if (from === undefined) return [];
  const near = house.solids.filter((solid) => Math.abs(solid.from - from) < EDGE_M);
  const roof = near.find(({ part, footM }) => part === 'body' && footM < LOW_M);
  if (roof === undefined || roof.topM < LOW_M) return [];
  const wall = near.find(
    ({ part, footM }) => part === 'parapet' && Math.abs(footM - roof.topM) < LOW_M,
  );
  const x = spot({ right: from, up: 0 })[0] - FIRST - 1;
  const y = (up: number) => spot({ right: 0, up })[1];
  const steps = [0, roof.topM, ...(wall === undefined ? [] : [wall.topM])];
  return [
    leadersDrawn(
      steps.slice(1).map((up): readonly [Spot, Spot] => [
        [spot({ right: from, up })[0], y(up)],
        [x, y(up)],
      ]),
    ),
    ...steps
      .slice(1)
      .flatMap((up, i) =>
        lengthDrawn([x, y(steps[i] ?? 0)], [x, y(up)], length(up - (steps[i] ?? 0))),
      ),
  ];
}

const NAME = 3;

/** In the widest part of the house, so that nobody takes an empty wall for an empty room. */
export function insideSaid(
  { house }: Pick<SectionSeen, 'house'>,
  { spot, k }: SectionPlace,
  { steel }: DrawingWords,
): readonly DrawingMark[] {
  const says = steel.section.inside;
  const [room] = house.solids
    .filter(({ part, footM }) => part === 'body' && footM < LOW_M)
    .sort((a, b) => b.to - b.from - (a.to - a.from));
  if (room === undefined || (room.to - room.from) * k < wordsWide(says, NAME) + 4) return [];
  const right = (room.from + room.to) / 2;
  const [x, top] = spot({ right, up: room.topM });
  const [, foot] = spot({ right, up: room.footM });
  if (foot - top < UNDER_ROOF * 2) return [];
  return [wordsAmid(says, [x, (top + foot) / 2 + 1], NAME, { ink: 'soft' })];
}

/** So much of the paper the lengths under the ground take. */
export const lanesHigh = (seen: SectionSeen, place: SectionPlace, words: DrawingWords): number =>
  lengthsDrawn(seen, place, words).lanes * LANE + NEXT / 2;
