import type { LoadsAsk } from './drawing-loads-facts';
import type { ShopSeen } from './drawing-shop';
import type { LegEnd } from './steel';
import { barPartOf, buildOrderOf, NO_STEP } from './steel-build-order';
import { tally } from './steel-list-feet';
import { hangerPart, hangerSize, spotPartsOf } from './steel-list-lines';
import {
  barKindOf,
  legEndOf,
  placesIn,
  SPOT_LENGTHS,
  type SteelMade,
  type SteelRowMade,
  type SteelSpotKind,
  spotKindOf,
} from './steel-maker';
import { STEEL_LEG_KINDS, type SteelBarKind, type SteelPartLine } from './steel-parts';
import type { PieceMark } from './steel-piece-marks';

/** The parts of one table by the step that puts them up: its bars by their marks, its small parts by their sizes. */

/** Bars of one mark that go up in a step; a leg by the line it stands on. */
export interface PieceUp {
  readonly kind: SteelBarKind;
  readonly mark: string;
  readonly mm: number;
  readonly n: number;
  readonly end: LegEnd | null;
}

/** The mark of each bar of the whole steel, by its place there. */
export type BarMarks = ReadonlyMap<number, PieceMark>;
export const markedBars = ({ marks }: Pick<ShopSeen, 'marks'>): BarMarks =>
  new Map(marks.flatMap((mark) => mark.bars.map((bar) => [bar, mark] as const)));

/** The bars of each step by their marks, and those that have none by their part. */
export function barsUp(
  made: SteelMade,
  whole: SteelMade,
  rows: readonly SteelRowMade[],
  marked: BarMarks,
) {
  const order = buildOrderOf(made).bars;
  const places = rows.flatMap(({ bars }) => placesIn(bars));
  const pieces = tally<{ at: number } & Omit<PieceUp, 'n'>>();
  const plain = tally<{ at: number; kind: SteelBarKind }>();
  places.forEach((bar, i) => {
    const at = order[i] ?? NO_STEP;
    const kind = barKindOf(whole.bars.kind[bar] as number);
    if (kind === null) return;
    const mark = marked.get(bar);
    if (mark === undefined) {
      plain.add(`${at}|${kind}`, { at, kind });
      return;
    }
    const end = STEEL_LEG_KINDS.includes(kind)
      ? (legEndOf(whole.bars.end[bar] as number)?.end ?? null)
      : null;
    const piece = { at, kind, mark: mark.name, mm: mark.cutMm, end };
    pieces.add(`${at}|${kind}|${mark.name}|${end}`, piece);
  });
  return {
    pieces: pieces.list(),
    plain: plain.list().flatMap(({ at, kind, n }) => {
      const part = barPartOf(kind);
      return part === null
        ? []
        : [{ at, line: { part, size: null, count: n, unit: null } as const }];
    }),
  };
}

/** The small parts of each step, by their part and size. */
export function spotsUp(
  made: SteelMade,
  { steel, concrete }: Pick<LoadsAsk, 'steel' | 'concrete'>,
) {
  const order = buildOrderOf(made).spots;
  const spots = tally<{ at: number; kind: SteelSpotKind; key: number }>();
  const metres = new Map<string, { at: number; kind: SteelSpotKind; m: number }>();
  for (let i = 0; i < made.spots.count; i++) {
    const kind = spotKindOf(made.spots.kind[i] as number);
    const [at, key] = [order[i] ?? NO_STEP, made.spots.key[i] as number];
    if (kind === null || at === NO_STEP) continue;
    if (!SPOT_LENGTHS.has(kind)) spots.add(`${at}|${kind}|${key}`, { at, kind, key });
    else {
      const m = made.spots.long[i] as number;
      metres.set(`${at}|${kind}`, { at, kind, m: (metres.get(`${at}|${kind}`)?.m ?? 0) + m });
    }
  }
  const listed = spots.list();
  const { hangers, lines } = steel.fixings;
  /** What the list of the steel calls a part that holds a rail to its roof; `null`: it is none of those. */
  const fixingOf = (kind: SteelSpotKind): Pick<SteelPartLine, 'part' | 'size'> | null => {
    if (kind === 'hanger') {
      // With more kinds of them on one design, a table does not know which are its own.
      const [hanger, ...more] = hangers;
      const size = hanger === undefined || more.length > 0 ? null : hangerSize(hanger);
      return { part: hangerPart({ resin: hangers.every(({ resin }) => resin) }), size };
    }
    const line = lines.find((one) => one.kind === kind);
    return line === undefined ? null : { part: line.kind, size: line.name };
  };
  return (at: number): readonly SteelPartLine[] => {
    const own = listed.filter((one) => one.at === at);
    return [
      ...spotPartsOf(
        made,
        own.map(({ kind, key, n }) => ({ kind, key, n, holds: null })),
        concrete,
      ),
      ...own.flatMap(({ kind, n }): readonly SteelPartLine[] => {
        const fixing = fixingOf(kind);
        return fixing === null ? [] : [{ ...fixing, count: n, unit: null }];
      }),
      ...[...metres.values()]
        .filter((one) => one.at === at)
        .map(({ kind, m }) => ({
          part: kind as SteelPartLine['part'],
          size: null,
          count: m,
          unit: 'm' as const,
        })),
    ];
  };
}
