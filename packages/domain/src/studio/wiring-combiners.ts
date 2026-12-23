import type { InverterFacts, StudioWiring } from './wiring';
import { endsOnBox } from './wiring';
import type { BoxId, StringId } from './wiring-ids';

/**
 * The combiners before a central inverter (`T-M05-006`): it takes hundreds of strings on one input, so they
 * come together near the panels, each with its fuse, and one thick cable goes on to it.
 */

/** One combiner takes this many strings. */
export const STRINGS_ON_COMBINER = 24;

export interface Combiner {
  readonly box: BoxId;
  /** Which one of that inverter, from 0. */
  readonly nth: number;
  readonly strings: readonly StringId[];
}

/** A list cut into so many parts, as even as they go. */
const evenly = <Item>(items: readonly Item[], count: number): readonly (readonly Item[])[] =>
  Array.from({ length: count }, (_, nth) =>
    items.slice(
      Math.floor((nth * items.length) / count),
      Math.floor(((nth + 1) * items.length) / count),
    ),
  );

export const isCentral = (spec: InverterFacts | undefined): boolean =>
  spec?.kind === 'inverter' && spec.sort === 'central';

/**
 * Every combiner of a wiring: as few as carry the strings of each input of a central inverter, as even as
 * they go. Strings of two inputs never meet: each input finds its own best volts.
 */
export function combinersOf({
  boxes,
  models,
  strings,
}: Pick<StudioWiring, 'boxes' | 'models' | 'strings'>): readonly Combiner[] {
  const central = new Set(models.filter(({ spec }) => isCentral(spec)).map(({ id }) => id));
  if (central.size === 0) return [];
  return boxes.flatMap(({ id: box, model }): Combiner[] => {
    if (!central.has(model)) return [];
    const inputs = new Map<number, StringId[]>();
    for (const { id, to } of strings) {
      if (endsOnBox(to) && to.box === box)
        inputs.set(to.input, [...(inputs.get(to.input) ?? []), id]);
    }
    return [...inputs]
      .sort(([a], [b]) => a - b)
      .flatMap(([, mine]) => evenly(mine, Math.ceil(mine.length / STRINGS_ON_COMBINER)))
      .map((each, nth) => ({ box, nth, strings: each }));
  });
}
