import type { GroundPoint } from './ground';
import { besideApart } from './panel-fill-beside';
import {
  alongOf,
  type FillFrame,
  type FillGround,
  fillFrame,
  fillGroundOf,
  groundAt,
} from './panel-fill-ground';
import { polished } from './panel-fill-polish';
import { bandsOf, partedStackOf, type StackAsk } from './panel-fill-stack';
import { type LaidTable, sunLinesOf, type TableKind, type TableRules } from './panel-fill-tables';
import type { PanelRoom } from './panel-room';
import type { RoomBlock } from './panel-room-blocks';
import type { PanelSunMap } from './panel-sun-map';

/**
 * The smart fill of one room. A neat layout — rows of one way, each running the whole
 * roof — is always tried; a mix of ways, rows of their own in each corner of the roof, or a stagger
 * is kept only where it holds clearly more, because neat rows are quicker to build and to clean.
 */

export interface FillAsk {
  readonly room: PanelRoom;
  /** The compass way the rows' low edge looks. */
  readonly turnDeg: number;
  /** The tables that may stand here; those a neat layout is made of share one `neat` number. */
  readonly kinds: readonly (TableKind & { readonly neat: number })[];
  readonly gapM: number;
  readonly betweenM: (front: TableKind, behind: TableKind) => number;
  readonly leastPanels: number;
  /** What else keeps panels away: ways across, rows that stay. */
  readonly more: readonly RoomBlock[];
  /** What a table keeps off by its high edge: the sun side of a thing that needs the sun. */
  readonly sunSides: (highM: number) => readonly RoomBlock[];
  readonly sun: PanelSunMap | null;
  /** A place with less of its sun than this stays empty, 0 to 1. */
  readonly leastSun: number;
  /** A layout that is not neat must hold this much more, as a share. */
  readonly mixGain: number;
  /** Panels lie on the roof itself: their columns line up from row to row. */
  readonly columns: boolean;
}

/** Tables laid in a room, on its own axes. */
export interface Filled {
  readonly frame: FillFrame;
  readonly tables: readonly LaidTable[];
}

/** A roof wider than this, in square metres, is parted at its own corners alone. */
export const WIDE_ROOF_M2 = 1_000;
/** Two cuts of the roof nearer than this along the rows are one, or a 26th of its width. */
const CUT_LEAST_M = 0.35;
const CUTS_MOST = 26;
/** Column lines tried across one panel's width. */
const COLUMNS_TRIED = 8;

const worthOf = (tables: readonly LaidTable[]) =>
  tables.reduce((sum, table) => sum + table.worth, 0);

/** The lines along which the roof may be parted: where an edge of it, or a thing on it, starts or ends. */
function cutsOf(ground: FillGround, frame: FillFrame, rings: readonly (readonly GroundPoint[])[]) {
  const width = ground.toU - ground.fromU;
  const least = Math.max(CUT_LEAST_M, width / CUTS_MOST);
  const lines = rings
    .flatMap((ring) => ring.map((at) => alongOf(frame, at)))
    .filter((u) => u > ground.fromU && u < ground.toU)
    .sort((a, b) => a - b);
  const cuts = [ground.fromU];
  for (const u of lines) if (u - (cuts.at(-1) as number) >= least) cuts.push(u);
  if (cuts.length > 1 && ground.toU - (cuts.at(-1) as number) < least) cuts.pop();
  return [...cuts, ground.toU];
}

/** The room on its rows' axes, for each height a table may stand at. */
function groundsOf(ask: FillAsk, frame: FillFrame) {
  const byHeight = new Map<string, FillGround>();
  return ({ lowM, highM }: Pick<TableKind, 'lowM' | 'highM'>): FillGround => {
    const stands = [...ask.room.blocks, ...ask.more].filter(
      (block) => block.overM === undefined || lowM < block.overM - 1e-6,
    );
    const sunSides = ask.sunSides(highM);
    const key = [
      ...stands.map((block) => block.id ?? block.why),
      ...(sunSides.length > 0 ? [highM] : []),
    ].join();
    const known = byHeight.get(key);
    if (known !== undefined) return known;
    const taken = [...stands, ...sunSides].map((block) => block.ring);
    const made = fillGroundOf(frame, ask.room.usable, taken);
    byHeight.set(key, made);
    return made;
  };
}

/** The neat layouts, each of one way of panel; on the roof itself, its columns in line. */
function neatest(ask: FillAsk, stackWith: StackWith): readonly LaidTable[] {
  const ways = [...new Set(ask.kinds.map((kind) => kind.neat))];
  const tries = ways.flatMap((neat) => {
    const kinds = ask.kinds.flatMap((kind, i) => (kind.neat === neat ? [i] : []));
    if (!ask.columns) return [stackWith(kinds, null, false)];
    const pitch = Math.max(...kinds.map((i) => ask.kinds[i]?.tiers[0]?.alongM ?? 0)) + ask.gapM;
    return Array.from({ length: COLUMNS_TRIED }, (_, i) =>
      stackWith(kinds, (i * pitch) / COLUMNS_TRIED, false),
    );
  });
  return tries.reduce<readonly LaidTable[]>(
    (best, stack) => (worthOf(stack) > worthOf(best) + 1e-9 ? stack : best),
    [],
  );
}

const lowestOf = (kinds: FillAsk['kinds']): TableKind =>
  kinds.reduce((low, kind) => (kind.lowM < low.lowM ? kind : low));

type StackWith = (
  kinds: readonly number[],
  columnAt: number | null,
  parted: boolean,
) => readonly LaidTable[];

/** The best layout of one room. */
export function panelsFilled(ask: FillAsk): Filled {
  const frame = fillFrame(ask.turnDeg);
  if (ask.room.usable.length === 0) return { frame, tables: [] };
  const groundFor = groundsOf(ask, frame);
  const ground = groundFor(lowestOf(ask.kinds));
  const width = ground.toU - ground.fromU;
  const wide = width * (ground.toV - ground.fromV) > WIDE_ROOF_M2;
  const sun = sunLinesOf(ground, frame, ask.sun, ask.leastSun);
  const stackWith: StackWith = (picked, columnAt, parted) => {
    const kinds = picked.map((i) => ask.kinds[i] as TableKind);
    const rules: TableRules = { gapM: ask.gapM, leastPanels: ask.leastPanels, columnAt };
    const stack: StackAsk = {
      ...{ ground, kinds, rules, sun, betweenM: ask.betweenM },
      groundOf: (k) => groundFor(kinds[k] as TableKind),
    };
    const bands = bandsOf(stack);
    const rings = [...ask.room.usable, ...(wide ? [] : ask.room.blocks.map((block) => block.ring))];
    const cuts = parted ? cutsOf(ground, frame, rings) : [ground.fromU, ground.toU];
    const laid = besideApart(stack, partedStackOf(stack, bands, cuts).tables);
    const tables = parted && !wide ? polished(stack, bands, laid) : laid;
    return tables.map((table) => ({ ...table, kind: picked[table.kind] as number }));
  };
  const neat = neatest(ask, stackWith);
  const all = ask.kinds.map((_, i) => i);
  const smart = stackWith(all, null, true);
  const better = worthOf(smart) > worthOf(neat) * (1 + ask.mixGain) + 1e-9;
  return { frame, tables: better ? smart : neat };
}

/** Where a table's tier stands: the middle of its panels, from above. */
export function tierMiddle(
  filled: Filled,
  kind: TableKind,
  table: LaidTable,
  gapM: number,
  i: number,
) {
  const tier = kind.tiers[i] as TableKind['tiers'][number];
  const count = table.counts[i] as number;
  const length = count * (tier.alongM + gapM) - gapM;
  const u = (table.starts[i] as number) + length / 2;
  return groundAt(filled.frame, u, table.front + tier.inM + tier.deepM / 2);
}
