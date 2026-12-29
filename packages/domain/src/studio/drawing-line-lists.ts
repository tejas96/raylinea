import type { CableMarked } from './drawing-electric';
import type { ListWords } from './drawing-electric-words';
import { kindsOn, type LineFactsAsk, modelRow, modelsOn, panelRow } from './drawing-line-facts';
import { nameOf, type PartCounted } from './drawing-parts';
import type { Grid, GridColumn } from './drawing-tables';
import type { DrawingWords } from './drawing-words';
import { kwOfPanels } from './panel-size';
import { type StringRead, stringVoltsOf } from './wiring-string-reads';

/** The lists beside the single line diagram: its parts, its strings, and what there is more than one of. */

type Shares<Column extends string> = Readonly<
  Record<Column, readonly [share: number, side: GridColumn['side'], bold?: true]>
>;

/** The columns of a list, each with the share of its width that it takes. */
function columnsOf<Column extends string>(
  { heads }: ListWords<Column>,
  shares: Shares<Column>,
): readonly GridColumn[] {
  return (Object.keys(shares) as Column[]).map((column) => {
    const [share, side, bold] = shares[column];
    return { ...{ head: heads[column], share, side }, ...(bold && { bold }) };
  });
}

export const partsGrid = (parts: readonly PartCounted[], { electric }: DrawingWords): Grid => ({
  title: electric.lists.parts.title,
  columns: columnsOf(electric.lists.parts, {
    number: [0.3, 'start', true],
    part: [1.45, 'start'],
    rating: [2.35, 'start'],
  }),
  rows: parts.map(({ number, part, many }) => [String(number), ...electric.lists.part(part, many)]),
});

/** What the panels of a string are together, and the short-circuit amps of one. */
function stringPanels({ panels: all }: LineFactsAsk['document'], { panels }: StringRead) {
  const kinds = panels.flatMap(({ row }) => {
    const found = all?.rows.find(({ id }) => id === row);
    return all?.kinds.find(({ id }) => id === found?.kind) ?? [];
  });
  const watts = kinds.map(({ spec }) => spec.watt);
  return {
    kw: watts.some((watt) => watt === null)
      ? null
      : watts.reduce<number>((sum, watt) => sum + kwOfPanels(1, watt ?? 0), 0),
    shortA: kinds[0]?.spec.iscA ?? null,
  };
}

/** The input of a string as a person reads it: `2`, and past one inverter `1.2`. */
export const inputNumber = ({ box, input }: Pick<StringRead, 'box' | 'input'>, boxes: number) =>
  `${boxes > 1 ? `${box}.` : ''}${input + 1}`;

/** What the lists read: the marked cables say what each string loses. */
interface LineListsAsk extends LineFactsAsk {
  readonly cables: readonly CableMarked[];
}

function stringsGrid({ document, wired, cables }: LineListsAsk, words: DrawingWords): Grid {
  const { lists, facts, cable } = words.electric;
  const { read, wiring } = wired;
  const { coldC, hotC } = wiring.air;
  const heads = { ...lists.strings.heads, cold: lists.voltsAt(coldC), hot: lists.voltsAt(hotC) };
  const or = (value: number | null | undefined, say: (value: number) => string) =>
    value == null ? words.none : say(value);
  return {
    title: read.strings.every(({ box }) => box === null) ? lists.lines : lists.strings.title,
    columns: columnsOf(
      { ...lists.strings, heads },
      {
        string: [0.7, 'start', true],
        panels: [0.8, 'end'],
        input: [0.8, 'end'],
        short: [0.9, 'end'],
        power: [0.95, 'end'],
        cold: [0.95, 'end'],
        hot: [0.95, 'end'],
        loss: [0.8, 'end'],
      },
    ),
    rows: read.strings.map((string) => {
      const volts = stringVoltsOf(string);
      const { kw, shortA } = stringPanels(document, string);
      const input = inputNumber(string, read.boxes.length);
      return [
        ...[String(string.nth), words.count(string.panels.length)],
        ...[string.box === null ? words.none : input, or(shortA, (amps) => facts.amps(amps, 1))],
        ...[or(kw, words.kwp), or(volts?.coldV, facts.volts), or(volts?.hotV, facts.volts)],
        cable.percent(cables[string.nth - 1]?.lossPercent ?? null),
      ];
    }),
  };
}

function boxesGrid({ wired }: LineFactsAsk, words: DrawingWords): Grid {
  const { lists, facts } = words.electric;
  return {
    title: lists.boxes.title,
    columns: columnsOf(lists.boxes, {
      inverter: [0.6, 'start', true],
      make: [2, 'start'],
      strings: [0.7, 'end'],
      dc: [1, 'end'],
      ac: [0.9, 'end'],
      ratio: [0.7, 'end'],
    }),
    rows: wired.read.boxes.map(({ nth, model, spec, strings, panelKw }) => {
      const acKw = spec?.acKw ?? null;
      return [
        ...[String(nth), nameOf(model), words.count(strings.length), words.kwp(panelKw)],
        ...[
          acKw === null ? words.none : words.kw(acKw),
          acKw === null ? words.none : facts.times(panelKw / acKw),
        ],
      ];
    }),
  };
}

/** The lists after the parts, the shortest first; one of the panels or of the inverters only past one model. */
export function lineGrids(ask: LineListsAsk, words: DrawingWords): readonly Grid[] {
  const { lists, facts } = words.electric;
  const kinds = kindsOn(ask.document);
  const models = modelsOn(ask.wired);
  const kindsGrid: Grid = {
    title: lists.kinds.title,
    columns: columnsOf(lists.kinds, {
      make: [2, 'start', true],
      power: [1.2, 'end'],
      open: [0.8, 'end'],
      short: [0.8, 'end'],
      works: [0.8, 'end'],
      current: [0.8, 'end'],
    }),
    rows: kinds.map((kind) => panelRow(kind, facts, words.none)),
  };
  const modelsGrid: Grid = {
    title: lists.models.title,
    columns: columnsOf(lists.models, {
      make: [1.6, 'start', true],
      volts: [1.5, 'end'],
      input: [1.5, 'end'],
      ac: [1.4, 'end'],
    }),
    rows: models.map((model) => modelRow(model, facts, words.none)),
  };
  return [
    ...(kinds.length > 1 ? [kindsGrid] : []),
    ...(models.length > 1 ? [modelsGrid] : []),
    ...(ask.wired.read.boxes.length > 1 ? [boxesGrid(ask, words)] : []),
    stringsGrid(ask, words),
  ].filter(({ rows }) => rows.length > 0);
}
