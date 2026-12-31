import { MM_PER_M } from '../format/measurement';
import { DRAWING_COLUMN } from './drawing-frame';
import type { TableGap } from './drawing-gaps';
import type { TablePlaced } from './drawing-placed';
import { guardsOn, type PlanAsk } from './drawing-plan';
import {
  type Block,
  type Fact,
  factsBlock,
  type Grid,
  notesBlock,
  pairsGrid,
  summed,
} from './drawing-tables';
import { roofsNamed, type ThingNamed } from './drawing-things';
import { type Across, offSquare, type ViewPlace } from './drawing-view';
import type { DrawingWords, LayoutWords, LegsMade } from './drawing-words';
import { numbersSaid } from './numbers-said';
import { kwOfPanels } from './panel-size';
import type { PanelKind } from './panels';
import { roofSlopeDeg } from './roof-built';
import { roofAreaM2 } from './roof-free-ground';
import { roofNameOf } from './roof-names';

/** What the array layout says in words and numbers: its facts, its lists and its notes. */

export interface LayoutAsk extends PlanAsk {
  readonly upDeg: number;
  readonly gaps: readonly TableGap[];
  /** The least way a person walks by: a narrower gap is marked. */
  readonly walkM: number;
  /** What the way to the roof and out of it takes; `null` where the market asks for nothing more. */
  readonly wayInM: number | null;
  /** `null`: the steel is not made. */
  readonly legs: LegsMade | null;
}

/** The tables and the gaps of the roofs that one sheet shows. */
export interface LayoutShown {
  readonly roofs: readonly number[];
  readonly tables: readonly TablePlaced[];
  readonly gaps: readonly TableGap[];
}

/** The ways the tables look, each once. */
const looksOf = (tables: readonly TablePlaced[], { tilted }: LayoutWords): readonly string[] => [
  ...new Set(tables.map(({ tiltDeg, facingDeg, tent }) => tilted(tiltDeg, facingDeg, tent))),
];

/** Every table with its place, right and up from the lowest place and the one furthest left of the plan. */
export function whereGrid(
  tables: readonly TablePlaced[],
  place: ViewPlace,
  from: Across,
  { count, degrees, layout, length }: DrawingWords,
): Grid {
  // Tables that all look one way say it once, in the facts.
  const each = looksOf(tables, layout).length > 1;
  const heads = [...layout.columns, ...(each ? layout.eachWay : [])];
  return {
    title: layout.where,
    columns: heads.map((head, i) =>
      i === 0
        ? { head, share: 0.9, side: 'start', bold: true }
        : { head, share: 1.15, side: 'end' },
    ),
    rows: tables.map(({ number, ring, wideM, deepM, highM, tiltDeg, facingDeg, tent }) => {
      // A turned table is found by its corner nearest to that place.
      const near = ring
        .map(place.across)
        .reduce((a, b) => (b.right + b.up < a.right + a.up ? b : a));
      return [
        count(number),
        ...[near.right - from.right, near.up - from.up, wideM, deepM, highM].map(length),
        ...(each ? [degrees(tiltDeg), tent ? layout.bothWays : layout.bearing(facingDeg)] : []),
      ];
    }),
  };
}

export const thingsGrid = (things: readonly ThingNamed[], { layout }: DrawingWords): Grid => ({
  title: layout.things,
  columns: [
    { head: '', share: 0.4, side: 'start', bold: true },
    { head: layout.thing, share: 3, side: 'start' },
    { head: layout.high, share: 0.9, side: 'end' },
  ],
  rows: things.map(({ tag, says, high }) => [tag?.letter ?? '', says, high]),
});

/** The narrow gaps with no room for their number on the plan: each length once, and where. */
export function tightFacts(
  unsaid: readonly TableGap[],
  { layout, length, count }: DrawingWords,
): readonly Fact[] {
  const by = new Map<string, TableGap[]>();
  for (const gap of unsaid) {
    const says = length(gap.metres);
    by.set(says, [...(by.get(says) ?? []), gap]);
  }
  return [...by].map(([says, gaps]): Fact => {
    const [first] = gaps;
    if (first === undefined || gaps.length > 1) return [says, layout.places(gaps.length)];
    const { beside, table } = first;
    const to = beside.is === 'table' ? { ...beside, number: count(beside.number) } : beside;
    return [says, layout.between(count(table), to)];
  });
}

/** A panel as it is bought: its make on one row, its power and its size on the next. */
const panelRows = (
  { brand, model, spec }: PanelKind,
  { layout, length, lengthUnit, place }: DrawingWords,
): readonly Fact[] => {
  const size =
    spec.lengthMm === null || spec.widthMm === null
      ? null
      : place.size(length(spec.lengthMm / MM_PER_M), lengthUnit(spec.widthMm / MM_PER_M));
  return [
    [layout.make, `${brand} ${model}`],
    [layout.one, layout.panel(spec.watt, size)],
  ];
};

/** Each make of panel once, and where there are more the tables that take it. */
function kindsSaid(
  kinds: readonly PanelKind[],
  tables: readonly TablePlaced[],
  words: DrawingWords,
): readonly (readonly Fact[])[] {
  // Two of one make and one size are one to who reads the sheet.
  const makes = new Map<string, { readonly rows: readonly Fact[]; readonly ids: string[] }>();
  for (const kind of kinds) {
    const rows = panelRows(kind, words);
    const same = makes.get(rows.join());
    if (same === undefined) makes.set(rows.join(), { rows, ids: [kind.id] });
    else same.ids.push(kind.id);
  }
  return [...makes.values()].map(({ rows, ids }) => {
    if (makes.size === 1) return rows;
    const take = tables.filter(({ row }) => ids.includes(row.kind));
    return [...rows, [words.layout.tables, numbersSaid(take.map(({ number }) => number))]];
  });
}

/** Two halves of a tent have one number. */
export const numbersIn = (tables: readonly TablePlaced[]): number =>
  new Set(tables.map(({ number }) => number)).size;

/** The panels of some tables and what they give, in kW; `null`: a datasheet does not say it. */
export function powerOf(
  { panels }: Pick<PlanAsk['document'], 'panels'>,
  tables: readonly TablePlaced[],
): { readonly panels: number; readonly kw: number | null } {
  const watt = new Map((panels?.kinds ?? []).map(({ id, spec }) => [id, spec.watt]));
  const each = tables.map(({ row, panels: placed }) => {
    const one = watt.get(row.kind) ?? null;
    return one === null ? null : kwOfPanels(placed.length, one);
  });
  return {
    panels: summed(tables, (table) => table.panels.length),
    kw: each.reduce((sum, one) => (sum === null || one === null ? null : sum + one), 0),
  };
}

/** Each of the roofs that holds some of the tables, by its name, with its panels and how large it is. */
export function panelsOnRoofs(
  { document, roofs, tables }: Pick<PlanAsk, 'document' | 'tables'> & Pick<LayoutShown, 'roofs'>,
  words: DrawingWords,
): readonly Fact[] {
  return roofsNamed(document, roofs).flatMap(({ index, name }): Fact[] => {
    const many = powerOf(
      document,
      tables.filter(({ roof }) => roof === index),
    ).panels;
    if (many === 0) return [];
    const area = words.area(roofAreaM2(document, index));
    return [[words.roof(name), words.layout.onRoof(many, area)]];
  });
}

/** Past this many kinds of panel, or roofs, their rows stand on a sheet of their own. */
const KINDS_MAX = 2;
const ROOFS_MAX = 4;

/** The panels of a sheet, and the rows that its column has no room for. */
export function panelFacts(
  ask: LayoutAsk,
  { roofs, tables, gaps }: LayoutShown,
  words: DrawingWords,
): { readonly block: Block; readonly more: readonly Grid[] } {
  const { document, legs } = ask;
  const { count, layout } = words;
  const used = (document.panels?.kinds ?? []).filter(({ id }) =>
    tables.some(({ row }) => row.kind === id),
  );
  const { panels, kw } = powerOf(document, tables);
  const kinds = kindsSaid(used, tables, words);
  const onRoofs = panelsOnRoofs({ document, roofs, tables }, words);
  const looks = looksOf(tables, layout);
  const numbers = numbersIn(tables);
  const whole = numbers === numbersIn(ask.tables);
  const least = leastOf(gaps);
  const kindRows: readonly Fact[] =
    kinds.length > KINDS_MAX ? [[layout.make, layout.ways(kinds.length)]] : kinds.flat();
  const facts: Fact[] = [
    ...kindRows,
    [layout.countPower, layout.many(panels, kw === null ? words.noPower : words.kwp(kw))],
    [layout.tiltFacing, looks.length > 1 ? layout.inList : (looks[0] ?? '')],
    // The legs are counted for the whole design, so a sheet of a part of it does not say them.
    ...(whole
      ? [[layout.tablesLegs, layout.legs(numbers, legs)] as const]
      : [[layout.tables, count(numbers)] as const]),
    ...(onRoofs.length > ROOFS_MAX ? [] : onRoofs),
    ...(Number.isFinite(least) ? [[layout.leastGap, words.lengthUnit(least)] as const] : []),
  ];
  return {
    block: factsBlock(layout.panels, facts),
    more: [
      ...(kinds.length > KINDS_MAX ? [pairsGrid(layout.panels, kinds.flat())] : []),
      ...(onRoofs.length > ROOFS_MAX ? [pairsGrid(layout.panels, onRoofs)] : []),
    ],
  };
}

const leastOf = (gaps: readonly TableGap[]): number =>
  gaps.reduce((least, { metres }) => Math.min(least, metres), Number.POSITIVE_INFINITY);

/** Along a slope a length on the plan is longer than it looks by so much, from this on worth a note. */
const LONGER = 1.005;

export function layoutNotes(
  { document, facts, upDeg, walkM, wayInM }: LayoutAsk,
  { roofs }: LayoutShown,
  words: DrawingWords,
): Block {
  const { layout } = words;
  const sloped = roofs.flatMap((i) => {
    const [roof, name] = [document.roofs[i], roofNameOf(document, i)];
    if (roof === undefined || name === null) return [];
    const times = 1 / Math.cos((roofSlopeDeg(roof, facts) * Math.PI) / 180);
    return times < LONGER ? [] : [{ says: words.roof(name), times: times.toFixed(2) }];
  });
  const SLOPED_MAX = 2;
  const off = Math.abs(offSquare(upDeg));
  const notes = [
    words.unit,
    layout.fromMark,
    layout.highFrom,
    ...(sloped.length > SLOPED_MAX
      ? [layout.allSlope]
      : sloped.map(({ says, times }) => layout.seenAbove(says, times))),
    ...(off < 0.1 ? [] : [words.offNorth(off)]),
    ...(guardsOn(document, roofs).many === 0 ? [layout.noGuard] : []),
    ...(wayInM === null || wayInM <= walkM ? [] : [layout.toStairs(words.lengthUnit(wayInM))]),
  ];
  return notesBlock(words.notes, notes, DRAWING_COLUMN.w);
}
