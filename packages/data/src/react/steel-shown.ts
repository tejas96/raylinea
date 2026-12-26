import {
  CARD_FRAMES,
  frameMaterialOf,
  frameNamedBy,
  frameRaftersNamed,
  isOwnSizesSource,
  panelsInRows,
  type RoofFacts,
  type SteelCardNote,
  type SteelFrame,
  type SteelHoldsCounted,
  type SteelTiedWhy,
  type SteelUnweighed,
  type StudioDocument,
  type StudioSteel,
  steelLooksOf,
  steelNotesOf,
  steelRowsByEngineer,
  steelRowsNoFrame,
  steelSaidOf,
  steelUnweighed,
} from '@raylinea/domain';
import {
  barCodeOf,
  holdsCountedOf,
  SPOT_MARKS,
  type SteelAnswer,
  type SteelRowMade,
  spotKindOf,
  steelTablesOf,
} from '@raylinea/domain/studio-kernel';
import type { SteelKitCounted } from './steel-card-view';
import { blockFeetOf } from './steel-feet-count';
import { holdsShownOf } from './steel-figures-view';
import type { SteelBarView, SteelShown } from './steel-screen-view';
import type { SteelGot } from './use-steel-reads';

/**
 * The Structure step's numbers as its screens say them: from the maker's answer for a
 * steel, its legs, kilos and bars to buy, and its notes in their order.
 */

/** What a screen reads of one made steel. */
export interface SteelFigures extends SteelHoldsCounted {
  /** Steel and aluminium, small parts in. */
  readonly kg: number;
  /** Whole bars to buy. */
  readonly bars: number;
  readonly notes: readonly SteelCardNote[];
  /**
   * A maker's systems as made from the tables the company typed (`R16`, `R17`), each roof's apart;
   * `null` with no maker's parts. A line's card counts its own (`kitCountedOf`).
   */
  readonly kit: SteelKitsMade | null;
  /** Each table's panel rows, by its place in the answer: a note's row numbers name them (`rows - 1`). */
  readonly tables: readonly (readonly string[])[];
  /** What its kilos leave out, as nobody gave it; `null`: nothing. */
  readonly unweighed: SteelUnweighed | null;
}

const CABLE = barCodeOf('cable');

type Kits = NonNullable<Exclude<SteelGot, 'failed'>['list']>['kits'];

/** A maker's systems as made: each roof and frame's kit, and each table's frame and cable lines. */
export interface SteelKitsMade {
  readonly kits: Kits;
  /** By the table's place in the answer, as `SteelFigures.tables`. */
  readonly tables: readonly { readonly frame: string; readonly cables: number }[];
}

/** A maker's parts over these kits, each by its name, and the anchors; a count not known stays so. */
function partsOf(kits: Kits) {
  const parts = new Map<string, number | null>();
  let anchors: number | null = null;
  for (const kit of kits) {
    if (kit.anchors !== null) anchors = (anchors ?? 0) + kit.anchors;
    for (const one of kit.counts) {
      const was = parts.get(one.name);
      parts.set(one.name, one.n === null || was === null ? null : (was ?? 0) + one.n);
    }
  }
  return { anchors, parts: [...parts].map(([name, n]) => ({ name, n })) };
}

/** A maker's kits as made, and each table's cable lines. */
function kitOf(got: Exclude<SteelGot, 'failed'>): SteelKitsMade | null {
  const kits = got.list?.kits ?? [];
  if (kits.length === 0) return null;
  const { bars, rows } = got.made;
  const cables = rows.map(() => 0);
  for (let i = 0; i < bars.count; i++) {
    const table = bars.row[i] as number;
    if (bars.kind[i] === CABLE) cables[table] = (cables[table] ?? 0) + 1;
  }
  return {
    kits,
    tables: rows.map((table, at) => ({ frame: table.frame, cables: cables[at] ?? 0 })),
  };
}

/**
 * One line's maker system counted: the kits of its roofs and of the frames its tables stand on, and the
 * cable lines drawn on its tables — never another line's, though the steel is made for every pick.
 * `null` where its tables hold no maker's parts.
 */
export function kitCountedOf(
  figures: Pick<SteelFigures, 'kit' | 'tables'>,
  /** The line's roofs, by their place in the design's roofs (a kit's `roof`). */
  roofs: ReadonlySet<number>,
  rows: ReadonlySet<string>,
): SteelKitCounted | null {
  const made = figures.kit;
  if (made === null) return null;
  const frames = new Set<string>();
  let lines = 0;
  made.tables.forEach((table, at) => {
    if (!(figures.tables[at] ?? []).some((row) => rows.has(row))) return;
    frames.add(table.frame);
    lines += table.cables;
  });
  const kits = made.kits.filter((kit) => roofs.has(kit.roof) && frames.has(kit.frame));
  return kits.length === 0 ? null : { lines, ...partsOf(kits) };
}

/** The rows of the design with steel, each with its table, frame, roof, hold and low edge: none gone with its panels. */
function rowsWithSteel(document: StudioDocument, steel: StudioSteel) {
  const rows = new Map((document.panels?.rows ?? []).map((row) => [row.id, row]));
  const { leadOf } = steelTablesOf(document, steel);
  return steel.rows.flatMap((own) => {
    const row = rows.get(own.row);
    return row === undefined
      ? []
      : [
          {
            ...{ table: leadOf.get(own.row) ?? own.row, frame: own.frame },
            ...{ roof: row.on, hold: row.hold, lowM: row.low.metres },
          },
        ];
  });
}

/** How many legs the maker moved off a thing, and how many found no free place. */
function legNotes(answer: SteelAnswer) {
  let moved = 0;
  let stuck = 0;
  for (const table of answer.made.rows) {
    for (const note of table.notes) {
      if (note.kind === 'moved') moved += 1;
      else if (note.kind === 'stuck') stuck += note.feet.length;
    }
  }
  return { moved, stuck };
}

/** The tables the maker found no way to make. */
const tablesNotMade = ({ made }: Pick<SteelAnswer, 'made'>): number =>
  made.rows.filter(({ notes }) => notes.some(({ kind }) => kind === 'not_made')).length;

/** Whether the maker made no part for a table: a place it only marks is none. */
function madeNothing({ spots }: SteelAnswer['made'], table: SteelRowMade): boolean {
  if (table.bars[0] !== table.bars[1]) return false;
  for (let i = table.spots[0]; i < table.spots[1]; i++) {
    const kind = spotKindOf(spots.kind[i] as number);
    if (kind === null || !SPOT_MARKS.has(kind)) return false;
  }
  return true;
}

/**
 * The tables with no steel, whatever they wait for, and the rows of panels given none; those an engineer
 * draws (`byEngineer`, their places in the maker's list) are counted apart.
 */
export function bareRowsOf(
  { made }: Pick<SteelAnswer, 'made'>,
  document: StudioDocument,
  steel: StudioSteel,
  byEngineer: readonly number[],
): number {
  const rows = document.panels?.rows ?? [];
  const bare = made.rows.filter(
    (table, at) => !byEngineer.includes(at) && madeNothing(made, table),
  );
  return bare.length + rows.length - rowsWithSteel(document, steel).length;
}

/** What the figures read beside the maker's answer. */
export interface FiguresFrom {
  /** Block feet start tied, and why: the notes say how they stand. */
  readonly tied: SteelTiedWhy | null;
  readonly facts: RoofFacts;
  /** The steel is the design's own, not one on offer: only then is what it leaves to put right said. */
  readonly stands: boolean;
}

/** The figures of a steel the maker answered; `null` while it has not, or failed. */
export function steelFiguresOf(
  got: SteelGot | undefined,
  document: StudioDocument,
  steel: StudioSteel,
  { tied, facts, stands }: FiguresFrom,
): SteelFigures | null {
  if (got === undefined || got === 'failed') return null;
  const { list } = got;
  const kg = list === null ? 0 : list.kg.steel + list.kg.aluminium;
  const bars = list === null ? 0 : list.sections.reduce((sum, section) => sum + section.bars, 0);
  const counts = legNotes(got);
  const panelRows = document.panels?.rows ?? [];
  const rows = rowsWithSteel(document, steel);
  const roofOf = new Map(panelRows.map((row) => [row.id, row.on]));
  const notes = steelNotesOf({
    rows,
    floors: steel.floors,
    blocks: {
      count: list?.civil.blocks ?? 0,
      concreteM3: list?.civil.concreteM3 ?? 0,
    },
    moved: counts.moved,
    stuck: counts.stuck,
    // A row with no steel whose roof takes a frame has its own note: only one that takes none is here.
    notMade: tablesNotMade(got) + steelRowsNoFrame(document, steel, facts),
    looks: stands ? steelLooksOf(document, facts) : [],
    stands,
    ...(tied === null ? {} : { tied }),
    blockFeet: blockFeetOf(got.made, document),
    said: steelSaidOf(got.made.rows, (row) => roofOf.get(row), steelRowsByEngineer(document)),
    faults: got.faults,
  });
  const tables = got.made.rows.map((table) => table.rows);
  const unweighed = steelUnweighed(document, steel);
  return {
    ...holdsCountedOf(got.made, got.made.rows),
    kg,
    bars,
    notes,
    kit: kitOf(got),
    tables,
    unweighed,
  };
}

/** How many panels the design holds. */
export const panelsIn = (document: StudioDocument): number =>
  panelsInRows(document.panels?.rows ?? []);

/** The section a frame is pictured by: its legs', else its rails'. */
export function shownOf(frame: SteelFrame | undefined): SteelShown | null {
  const part = frame?.parts.leg ?? frame?.parts.rail ?? null;
  if (part === null) return null;
  const { shape, h, b, t, lip } = part;
  return { shape, h, b, t, ...(lip === undefined ? {} : { lip }) };
}

/** The code a steel's start sizes come from; `null` for the app's own. */
export function codeOf(steel: StudioSteel | null): string | null {
  const source = steel?.frames[0]?.limits.source ?? null;
  return source === null || isOwnSizesSource(source) ? null : source;
}

/**
 * What the steel is: the kind of frame most rows stand on, each frame named by its real legs as a hand
 * may have changed them (`frameNamedBy`: a tube frame given strut legs is a strut frame), never the
 * card's last pick — and then the rafters' section of the frame of that kind most rows stand on, which
 * stay the frame's own; how many other kinds the steel has; and the material of the roof most of its
 * rows stand on: a rail frame is named by what its roof gives ("Rails on the purlins"). A frame no row
 * of these stands on names nothing, so one roof's rows are never named by another roof's frame.
 */
function frameNamed(document: StudioDocument, steel: StudioSteel) {
  const rowsOf = new Map<string, number>();
  const onFrame = new Map<string, number>();
  const kindOf = new Map(steel.frames.map((frame) => [frame.id, frameNamedBy(frame)]));
  for (const row of rowsWithSteel(document, steel)) {
    const kind = kindOf.get(row.frame);
    if (kind === undefined) continue;
    rowsOf.set(kind, (rowsOf.get(kind) ?? 0) + 1);
    onFrame.set(row.frame, (onFrame.get(row.frame) ?? 0) + 1);
  }
  const [most] = [...rowsOf.entries()].sort((a, b) => b[1] - a[1]);
  const frame = CARD_FRAMES.find((kind) => kind === most?.[0]) ?? null;
  const named = steel.frames
    .filter((each) => kindOf.get(each.id) === frame && onFrame.has(each.id))
    .sort((a, b) => (onFrame.get(b.id) ?? 0) - (onFrame.get(a.id) ?? 0));
  const first = named[0];
  return {
    frame,
    rafters: first === undefined ? null : frameRaftersNamed(first),
    size: shownOf(named[0]),
    others: Math.max(0, rowsOf.size - 1),
    material: frameMaterialOf(document, steel, named),
  };
}

/** The bar at rest. */
export function steelBarOf(
  document: StudioDocument,
  steel: StudioSteel,
  figures: SteelFigures | null,
  coming: boolean,
): SteelBarView {
  return {
    ...frameNamed(document, steel),
    ...holdsShownOf(figures),
    kg: figures?.kg ?? null,
    bars: figures?.bars ?? null,
    barM: steel.frames[0]?.barM.metres ?? 0,
    coming,
    notes: figures?.notes.length ?? 0,
    unweighed: steelUnweighed(document, steel),
  };
}
