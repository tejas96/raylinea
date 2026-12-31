import type { PanelMarketFacts } from '../format/panel-facts';
import { ridgeGapOf } from './frame-ends';
import { type FillAsk, type Filled, panelsFilled, tierMiddle } from './panel-fill';
import type { LaidTable, TableKind } from './panel-fill-tables';
import { holdAt } from './panel-holds';
import type { PanelLie, RowDraft } from './panel-layout';
import type { PanelRoom } from './panel-room';
import type { RoomBlock } from './panel-room-blocks';
import { type PanelSize, panelSizeOf } from './panel-rows';
import { leastShareOf } from './panel-sun';
import type { PanelSunMap } from './panel-sun-map';
import { keepsWinterGap, type WinterGap } from './panel-winter-gap';
import { PANELS_UP_MAX, type PanelHold, type PanelKind, type PanelRow } from './panels';

/**
 * One room filled with rows of one panel model: the tables its hold and its layout
 * allow, laid by the smart fill, and handed back as the rows a design saves.
 */

export interface LayAsk {
  readonly room: PanelRoom;
  readonly kind: PanelKind;
  readonly hold: PanelHold;
  /** On a flat roof: how its rows lie; on a sloped one the panels follow its side. */
  readonly lie: PanelLie;
  /** Panels lie on the roof itself: a side of a sloped roof, or a flat sheet. */
  readonly flatOn: boolean;
  /** Nobody walks round the panels along the roof's edge. */
  readonly edgeShut: boolean;
  /** The compass way the rows' low edge looks; a tent's first side. */
  readonly turnDeg: number;
  /** A person's choice; absent, the fill picks for each row. */
  readonly way?: PanelRow['way'];
  /** The heights a low edge may stand at, over the surface. */
  readonly lows: readonly number[];
  readonly facts: PanelMarketFacts;
  readonly wayM: number;
  readonly winterGap: WinterGap;
  readonly more: readonly RoomBlock[];
  readonly sunSides: FillAsk['sunSides'];
  readonly sun: PanelSunMap | null;
  /** Places with less of their sun than the market's limit are used too. */
  readonly shady: boolean;
  /** Rows stand as near as a person can pass, whatever the winter shade. */
  readonly closer: boolean;
}

/** What the tables of a room are made of. */
export type TableAsk = Pick<
  LayAsk,
  'room' | 'kind' | 'hold' | 'lie' | 'flatOn' | 'edgeShut' | 'way' | 'lows' | 'facts' | 'wayM'
>;

const RADIANS = Math.PI / 180;
const UPRIGHT = 'upright' as const;
const SIDEWAYS = 'sideways' as const;

/** The tilt rows of a layout start at, from the surface. */
export function tiltOf(ask: Pick<LayAsk, 'flatOn' | 'lie' | 'facts'>): number {
  if (ask.flatOn) return 0;
  const { rows, tents, block } = ask.facts.tiltDeg;
  return ask.lie === 'east_west' ? tents : ask.lie === 'block' ? block : rows;
}

/** A table of these tiers, from the front one back. */
function tableOf(
  ways: readonly PanelRow['way'][],
  sizes: Readonly<Record<'upright' | 'sideways', PanelSize>>,
  at: {
    readonly lowM: number;
    readonly tiltDeg: number;
    readonly slopeDeg: number;
    readonly gapM: number;
    /** How far apart a tent's two sides stand at its top, their panels lying `way`. */
    readonly ridgeOf: (way: PanelRow['way']) => number;
    /** The way a table of two tiers keeps before and behind it. */
    readonly wayM: number;
  },
  form: 'row' | 'tent',
): TableKind {
  // From above a panel is shorter by its whole pitch: its side's slope and its own tilt.
  const seen = Math.cos((at.tiltDeg + at.slopeDeg) * RADIANS);
  const wayM = ways.length > 1 ? at.wayM : 0;
  let inM = wayM;
  let up = 0;
  const tiers = ways.map((way) => {
    const size = sizes[way === SIDEWAYS ? SIDEWAYS : UPRIGHT];
    const tier = { way, alongM: size.alongM, deepM: size.upM * seen, inM };
    // The two sides of a tent stand their own gap apart; tiers on one plane, a panel gap along it.
    inM += tier.deepM + (form === 'tent' ? at.ridgeOf(tier.way) : at.gapM * seen);
    up += size.upM + at.gapM;
    return tier;
  });
  const last = tiers.at(-1) as (typeof tiers)[number];
  const slant = form === 'tent' ? (tiers[0]?.deepM ?? 0) / seen : up - at.gapM;
  return {
    form,
    tiers,
    deepM: last.inM + last.deepM + wayM,
    wayM,
    lowM: at.lowM,
    highM: at.lowM + slant * Math.sin(at.tiltDeg * RADIANS),
  };
}

type Ways = readonly ('upright' | 'sideways')[];
const ONE_DEEP: readonly Ways[] = [[UPRIGHT], [SIDEWAYS]];
const TWO_DEEP: readonly Ways[] = [
  [UPRIGHT, UPRIGHT],
  [SIDEWAYS, SIDEWAYS],
];
const MIXED: readonly Ways[] = [
  [UPRIGHT, SIDEWAYS],
  [SIDEWAYS, UPRIGHT],
];

/** Panels lie on a level sheet: a person gets to each from a way beside its table, as on any flat roof. */
const liesLevel = (ask: Pick<LayAsk, 'flatOn' | 'room'>): boolean =>
  ask.flatOn && ask.room.side === null;

/** The tables a layout is made of: none on a flat roof is deeper than two panels. */
function shapesOf(ask: TableAsk): readonly Ways[] {
  if (liesLevel(ask)) return [...ONE_DEEP, ...TWO_DEEP, ...MIXED];
  if (ask.flatOn) return ONE_DEEP;
  if (ask.lie === 'east_west') return TWO_DEEP;
  if (ask.lie === 'block') return [...ONE_DEEP, ...TWO_DEEP, ...MIXED];
  return ask.hold === 'walk_under' ? [...ONE_DEEP, ...TWO_DEEP] : ONE_DEEP;
}

/** The kinds of table the fill may lay, at each height; each neat layout is of one way alone. */
function kindsOf(ask: TableAsk): FillAsk['kinds'] | null {
  const upright = panelSizeOf(ask.kind.spec, UPRIGHT);
  const sideways = panelSizeOf(ask.kind.spec, SIDEWAYS);
  if (upright === null || sideways === null) return null;
  const sizes = { upright, sideways };
  const form = !ask.flatOn && ask.lie === 'east_west' ? 'tent' : 'row';
  const shapes = shapesOf(ask).filter(
    (ways) => ask.way === undefined || ways.every((way) => way === ask.way),
  );
  const { slopeDeg } = ask.room.ground;
  // Along an edge nobody walks, the second of two tiers is reached from a way of its own.
  const wayM = liesLevel(ask) && ask.edgeShut ? ask.wayM : 0;
  const { gapM } = ask.facts;
  const ridgeOf = (way: PanelRow['way']) => ridgeGapOf({ way, hold: ask.hold }, gapM);
  const at = { tiltDeg: tiltOf(ask), slopeDeg, gapM, ridgeOf, wayM };
  return ask.lows.flatMap((lowM) =>
    shapes.map((ways, i) => ({
      ...tableOf(ways, sizes, { ...at, lowM }, form),
      neat: ways.every((way) => way === UPRIGHT)
        ? 0
        : ways.every((way) => way === SIDEWAYS)
          ? 1
          : i,
    })),
  );
}

/** The least any of its tables' high edges stands over the surface; `null` for a panel with no size. */
export function leastHighOf(ask: TableAsk): number | null {
  const highs = (kindsOf(ask) ?? []).map(({ highM }) => highM);
  return highs.length === 0 ? null : Math.min(...highs);
}

/** The gap from the end of one table to the start of the next. */
function betweenOf(ask: LayAsk): FillAsk['betweenM'] {
  const gapM = ask.facts.gapM * Math.cos(ask.room.ground.slopeDeg * RADIANS);
  if (liesLevel(ask)) return (front, behind) => ask.wayM - front.wayM - behind.wayM;
  if (ask.flatOn) return () => gapM;
  const rows = ask.lie === 'house' || ask.lie === 'sun';
  return (front, behind) => {
    const shade =
      rows && keepsWinterGap(ask) ? ask.winterGap(front.highM - behind.lowM, ask.turnDeg) : 0;
    return Math.max(ask.wayM, shade);
  };
}

/** Tables of one way that stand against each other with their columns in line are one taller table. */
function merged(tables: readonly LaidTable[], kinds: readonly TableKind[], stepM: number) {
  const piles: LaidTable[][] = [];
  for (const table of [...tables].sort((a, b) => a.front - b.front)) {
    const kind = kinds[table.kind] as TableKind;
    const pile = piles.find((each) => {
      const top = each.at(-1) as LaidTable;
      return (
        each.length < PANELS_UP_MAX &&
        top.kind === table.kind &&
        top.counts[0] === table.counts[0] &&
        Math.abs((top.starts[0] as number) - (table.starts[0] as number)) < LINED_UP_M &&
        Math.abs(table.front - top.front - kind.deepM - stepM) < LINED_UP_M
      );
    });
    if (pile === undefined) piles.push([table]);
    else pile.push(table);
  }
  return piles;
}
/** Two columns, or two touching rows, within this are in line. */
const LINED_UP_M = 0.015;

/** The rows a filled room holds, each at its exact place; the save keeps their direction so fine. */
function rowsOf(ask: LayAsk, filled: Filled, kinds: readonly TableKind[]): RowDraft[] {
  const { facts } = ask;
  const tiltDeg = tiltOf(ask);
  const base = {
    on: ask.room.on,
    kind: ask.kind.id,
    out: [],
    tilt: { degrees: tiltDeg, setBy: 'system' as const },
    gap: { metres: facts.gapM, setBy: 'system' as const },
    hold: ask.hold,
    setBy: 'system' as const,
  };
  const turnDeg = (Math.round((((ask.turnDeg % 360) + 360) % 360) * 100) % 36_000) / 100;
  const low = (metres: number) => ({
    metres: Math.round(metres * 100) / 100,
    setBy: 'system' as const,
  });
  const stepM = facts.gapM * Math.cos(ask.room.ground.slopeDeg * RADIANS);
  const piles = ask.flatOn
    ? merged(filled.tables, kinds, stepM)
    : filled.tables.map((table) => [table]);
  return piles.flatMap((pile): RowDraft[] => {
    const first = pile[0] as LaidTable;
    const kind = kinds[first.kind] as TableKind;
    const across = first.counts[0] as number;
    const oneWay = kind.tiers.every((tier) => tier.way === kind.tiers[0]?.way);
    if (oneWay) {
      const front = tierMiddle(filled, kind, first, facts.gapM, 0);
      const last = pile.at(-1) as LaidTable;
      const behind = tierMiddle(filled, kind, last, facts.gapM, kind.tiers.length - 1);
      const at = { east: (front.east + behind.east) / 2, north: (front.north + behind.north) / 2 };
      const form = kind.form;
      const up = form === 'tent' ? 1 : pile.length * kind.tiers.length;
      const way = kind.tiers[0]?.way ?? UPRIGHT;
      const stands = { hold: holdAt(ask.hold, kind.lowM), low: low(kind.lowM) };
      return [{ ...base, form, at, turnDeg, way, across, up, ...stands }];
    }
    // A table of two ways is two rows on one plane: the one behind starts where the first ends.
    let lowM = kind.lowM;
    return kind.tiers.map((tier, i): RowDraft => {
      const at = tierMiddle(filled, kind, first, facts.gapM, i);
      const row = {
        ...base,
        ...{ form: 'row' as const, at, turnDeg, way: tier.way, up: 1 },
        across: first.counts[i] as number,
        hold: holdAt(ask.hold, kind.lowM),
        low: low(lowM),
      };
      const slant = tier.deepM / Math.cos(tiltDeg * RADIANS) + facts.gapM;
      lowM += slant * Math.sin(tiltDeg * RADIANS);
      return row;
    });
  });
}

/** One room filled: the most panels that keep every rule, as rows. */
export function roomLaid(ask: LayAsk): readonly RowDraft[] {
  const kinds = kindsOf(ask);
  if (kinds === null || kinds.length === 0) return [];
  const filled = panelsFilled({
    room: ask.room,
    turnDeg: ask.turnDeg,
    kinds,
    gapM: ask.facts.gapM,
    betweenM: betweenOf(ask),
    leastPanels: LEAST_PANELS,
    more: ask.more,
    sunSides: ask.sunSides,
    sun: ask.sun,
    leastSun: ask.shady ? 0 : leastShareOf(ask.facts.shadeLimitPercent),
    mixGain: ask.facts.mixGainPercent / 100,
    columns: ask.flatOn && !liesLevel(ask),
  });
  return rowsOf(ask, filled, kinds);
}
/** A table has two panels or more. */
export const LEAST_PANELS = 2;
