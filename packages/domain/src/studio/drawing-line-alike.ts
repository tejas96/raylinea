import type { LinePart, MadePart } from './drawing-electric';
import { type BoxLineParts, partKey } from './drawing-parts';

/**
 * The single line diagram as a tree, before it has a place on the paper: the strings of each inverter, the
 * inverters of each ACDB, the ACDBs of each main one. What is alike stands once with its numbers, as far as the
 * sheet asks it.
 */

/** How much stands once: nothing; what is equal in every fact; all inverters of one model. */
export const LINE_LEVELS = ['each', 'equal', 'model'] as const;
export type LineLevel = (typeof LINE_LEVELS)[number];

/** Strings on one line of the diagram. */
export interface StringsAt {
  readonly nths: readonly number[];
  /** The cables that lead on from them: their own, or those of their combiners. */
  readonly marks: readonly number[];
  /** The fewest and the most panels of one of them. */
  readonly panels: readonly [least: number, most: number];
  /** Its input by its number; `null` for strings of several, and where they end at a combiner. */
  readonly input: number | null;
  /** The SPD of an input hangs at its first string. */
  readonly first: boolean;
  /** With an SPD at the panels. */
  readonly atPanels: boolean;
  /** Panels of it have an optimiser. */
  readonly optimised: boolean;
  /** It goes through a fuse before the inverter. */
  readonly fused: boolean;
  /** What the combiners they end at are, and their numbers; no part: straight to the inverter, no number: the only one. */
  readonly combinerParts: readonly LinePart[];
  readonly combiners: readonly number[];
}

/** What feeds an ACDB: inverters, AC lines of small ones, or the battery on that side. */
export interface SourceAt {
  readonly is: 'box' | 'line' | 'battery';
  /** The inverters by their numbers, or the lines by those of their strings. */
  readonly nths: readonly number[];
  readonly strings: readonly StringsAt[];
  /** What stands with an inverter; `null` for the others. */
  readonly made: BoxLineParts | null;
  /** The small inverter of a line, or the battery. */
  readonly itself: MadePart | null;
  /** Its breaker in the ACDB; `null`: its cable is not made. */
  readonly breaker: LinePart | null;
  /** The cables into the ACDB, and those of the batteries, by their marks. */
  readonly marks: readonly number[];
  readonly batteryMarks: readonly number[];
}

export interface BoardAt {
  /** By their numbers; none for the only one. */
  readonly nths: readonly number[];
  readonly many: number;
  /** The breaker its power leaves by, and what opens on a leak: more than one where ACDBs that differ stand once. */
  readonly outs: readonly LinePart[];
  readonly leaks: readonly LinePart[];
  /** The cable its power leaves by. */
  readonly marks: readonly number[];
  /** Its breaker in the main ACDB. */
  readonly breakers: readonly LinePart[];
  /** Whether an ACDB is there; with none its sources go to a transformer of their own. */
  readonly stands: boolean;
  readonly sources: readonly SourceAt[];
}

/** ACDBs with the main one that they end at; `main`: `null`: there is none. */
export interface GroupAt {
  readonly main: Omit<BoardAt, 'sources' | 'breakers' | 'stands'> | null;
  readonly boards: readonly BoardAt[];
}

export const span = (values: readonly number[]): readonly [number, number] => [
  Math.min(...values),
  Math.max(...values),
];

/** Those of one key together, in the order of the first of each. */
export function together<Item>(
  items: readonly Item[],
  keyOf: (item: Item) => string,
  merged: (same: readonly [Item, ...Item[]]) => Item,
): readonly Item[] {
  const by = new Map<string, [Item, ...Item[]]>();
  for (const item of items) {
    const key = keyOf(item);
    const had = by.get(key);
    if (had === undefined) by.set(key, [item]);
    else had.push(item);
  }
  return [...by.values()].map((same) => (same.length === 1 ? same[0] : merged(same)));
}

/** Each part once. */
const unlike = (parts: readonly LinePart[]): readonly LinePart[] => [
  ...new Map(parts.map((part) => [partKey(part), part])).values(),
];

const all = <Item, Value>(items: readonly Item[], of: (item: Item) => readonly Value[]) =>
  items.flatMap(of);

const stringsMerged = (same: readonly [StringsAt, ...StringsAt[]]): StringsAt => ({
  ...same[0],
  nths: all(same, ({ nths }) => nths),
  marks: all(same, ({ marks }) => marks),
  panels: span(same.flatMap(({ panels }) => panels)),
  input: null,
  first: same.some(({ first }) => first),
  atPanels: same.some(({ atPanels }) => atPanels),
  optimised: same.some(({ optimised }) => optimised),
  fused: same.some(({ fused }) => fused),
  combiners: all(same, ({ combiners }) => combiners),
  combinerParts: unlike(all(same, ({ combinerParts }) => combinerParts)),
});

/** What makes strings another line: at `model`, only whether they end at a combiner. */
const stringsKey =
  (level: LineLevel) =>
  ({ panels, atPanels, optimised, fused, combinerParts }: StringsAt): string => {
    const combined = combinerParts.length > 0;
    if (level === 'model') return String(combined);
    return JSON.stringify([combined ? combinerParts : panels, atPanels, optimised, fused]);
  };

/** The first of each part that any of some inverters has. */
function madeMerged(boxes: readonly SourceAt[]): BoxLineParts | null {
  const made = boxes.flatMap((box) => box.made ?? []);
  const [first] = made;
  if (first === undefined) return null;
  const any = <Key extends keyof BoxLineParts>(key: Key) =>
    made.map((one) => one[key]).find((part) => part !== null);
  return {
    ...{ fuse: any('fuse') ?? null, isolator: any('isolator') ?? null },
    ...{ surge: any('surge') ?? null, door: any('door') ?? null },
    ...{ battery: any('battery') ?? null, batteryFuse: any('batteryFuse') ?? null },
    ...{ inverter: first.inverter, acIsolator: any('acIsolator') ?? null },
    acSurge: any('acSurge') ?? null,
  };
}

/** Lines of strings that stand at one place in several inverters, or all in one line. */
function stringsAcross(sources: readonly SourceAt[], level: LineLevel): readonly StringsAt[] {
  const [first] = sources;
  if (first === undefined) return [];
  if (level === 'model')
    return together(
      sources.flatMap(({ strings }) => strings),
      stringsKey(level),
      stringsMerged,
    );
  return first.strings.flatMap((_, i) => {
    const [one, ...more] = sources.flatMap(({ strings }) => strings[i] ?? []);
    return one === undefined ? [] : [stringsMerged([one, ...more])];
  });
}

const sourcesMerged =
  (level: LineLevel) =>
  (same: readonly [SourceAt, ...SourceAt[]]): SourceAt => ({
    ...same[0],
    nths: all(same, ({ nths }) => nths),
    strings: stringsAcross(same, level),
    made: madeMerged(same),
    marks: all(same, ({ marks }) => marks),
    batteryMarks: all(same, ({ batteryMarks }) => batteryMarks),
  });

const sourceKey =
  (level: LineLevel) =>
  ({ is, strings, made, itself, breaker }: SourceAt): string =>
    JSON.stringify(
      level === 'model'
        ? [is, made?.inverter, itself, breaker]
        : [
            is,
            strings.map((line) => [stringsKey(level)(line), line.nths.length]),
            made,
            itself,
            breaker,
          ],
    );

/** A source as a level draws it: its equal strings on one line. */
const sourceDrawn = (source: SourceAt, level: LineLevel): SourceAt =>
  level === 'each'
    ? source
    : { ...source, strings: together(source.strings, stringsKey(level), stringsMerged) };

export const sourcesDrawn = (
  sources: readonly SourceAt[],
  level: LineLevel,
): readonly SourceAt[] =>
  level === 'each'
    ? sources
    : together(
        sources.map((source) => sourceDrawn(source, level)),
        sourceKey(level),
        sourcesMerged(level),
      );

export const boardKey =
  (level: LineLevel) =>
  ({ outs, leaks, breakers, stands, sources }: BoardAt): string =>
    level === 'model'
      ? String(stands)
      : JSON.stringify([
          ...[outs, leaks, breakers, stands],
          sources.map((source) => [sourceKey(level)(source), source.nths.length]),
        ]);

export const boardsMerged =
  (level: LineLevel) =>
  (same: readonly [BoardAt, ...BoardAt[]]): BoardAt => ({
    ...same[0],
    nths: all(same, ({ nths }) => nths),
    many: same.reduce((sum, { many }) => sum + many, 0),
    marks: all(same, ({ marks }) => marks),
    outs: unlike(all(same, ({ outs }) => outs)),
    leaks: unlike(all(same, ({ leaks }) => leaks)),
    breakers: unlike(all(same, ({ breakers }) => breakers)),
    sources: together(
      same.flatMap(({ sources }) => sources),
      sourceKey(level),
      sourcesMerged(level),
    ),
  });

/** Main ACDBs with their ACDBs, those that are alike together. */
export function groupsTogether(groups: readonly GroupAt[], level: LineLevel): readonly GroupAt[] {
  const keyOf = ({ main, boards }: GroupAt) =>
    level === 'model'
      ? String(main !== null)
      : JSON.stringify([
          main?.outs,
          main?.leaks,
          boards.map((one) => [boardKey(level)(one), one.many]),
        ]);
  return together(groups, keyOf, (same) => ({
    main: same[0].main && {
      ...same[0].main,
      nths: all(same, ({ main }) => main?.nths ?? []),
      many: same.length,
      outs: unlike(all(same, ({ main }) => main?.outs ?? [])),
      leaks: unlike(all(same, ({ main }) => main?.leaks ?? [])),
    },
    boards: together(
      all(same, ({ boards }) => boards),
      boardKey(level),
      boardsMerged(level),
    ),
  }));
}
