import type { RoofAsked, SteelClash, SteelNote } from './steel-said';

/**
 * What the steel maker says of its tables, as lines a person reads: each note on
 * the card or in More with what to do, and in the engineer's list — one line a kind, the rows it is on
 * named. A few kinds reach the person another way and are left out here: the card's own notes (legs
 * moved or stuck, rows with no maker, beams not known), a cap on a column stub (the engineer's caps),
 * rail-less turning (the card's yes), the low edge a frame sets (written on the yes), a cable's pull
 * not known (the tile's words and the engineer's cable line), the edge strip (the place's facts), a
 * pergola's head room and its beams (its sheet, and the engineer's pergola line).
 */

/** What a leg met, in the words a line says it: a house's end is an edge, a place kept free is free. */
export const STEEL_CLASH_SAID = {
  thing: 'thing',
  opening: 'opening',
  edge: 'edge',
  drain: 'drain',
  joint: 'joint',
  house_end: 'edge',
  keep_free: 'free',
  safety: 'safety',
  walk: 'walk',
} as const satisfies Readonly<Record<SteelClash, string>>;
export type SteelClashSaid = (typeof STEEL_CLASH_SAID)[SteelClash];

/** Notes a person reads another way, as above. */
const ELSEWHERE = [
  'moved',
  'stuck',
  'not_made',
  'stub',
  'beams_unknown',
  'turn',
  'low_set',
  'pull_unknown',
  'edge_strip',
  'head_room',
] as const satisfies readonly SteelNote['kind'][];
type Elsewhere = (typeof ELSEWHERE)[number];

/** Notes an engineer decides or draws, or that leave rows with no steel: they stand with the tall frames. */
export const STEEL_SAID_ENGINEER = [
  'failed',
  'no_frame',
  'beams_along',
  'beams_apart',
  'engineer',
  'side_off',
  'no_size',
  'cable_cannot',
  'cable_anchors',
  'block_open',
  'over_thing',
  'head_room_open',
  'bolt_deep',
  'anchor_deep',
  'anchor_edge',
  'no_rib',
  'no_support',
] as const satisfies readonly SteelNote['kind'][];
type EngineerKind = (typeof STEEL_SAID_ENGINEER)[number];

/** A maker's note an engineer decides or draws. */
export type SteelSaidEngineer = Extract<SteelNote, { readonly kind: EngineerKind }>;
/** Every other note the maker says of the steel, each with what to do: a new kind of note lands here. */
export type SteelSaidPlain = Exclude<
  SteelNote,
  { readonly kind: Elsewhere | EngineerKind | 'asks' }
>;
export type SteelMakerSaid = SteelSaidEngineer | SteelSaidPlain;

/** The rows of the design a line is on, by their numbers from 1 (a table's place in the answer, plus one). */
export type SteelRowNumbers = readonly number[];

/** The maker's notes as lines: a fact asked, what an engineer decides, and the rest. */
export type SteelSaidNote =
  /**
   * A fact a roof's frame stands on a start value for, or waits on: on `roofs` (their ids), for the
   * floor's sheet to open on; `bare`: some of its rows have no steel until it is said.
   */
  | {
      readonly kind: 'asked';
      readonly fact: RoofAsked;
      readonly rows: SteelRowNumbers;
      readonly roofs: readonly string[];
      readonly bare: boolean;
    }
  /** `roofs`: the roofs of those rows, by id. */
  | {
      readonly kind: 'engineer';
      readonly say: SteelSaidEngineer;
      readonly rows: SteelRowNumbers;
      readonly roofs: readonly string[];
    }
  | {
      readonly kind: 'said';
      readonly say: SteelSaidPlain;
      readonly rows: SteelRowNumbers;
      readonly roofs: readonly string[];
    };

/** What a table of the maker's answer gives the lines: its notes, its panel rows, and its parts. */
export interface SaidTable {
  readonly notes: readonly SteelNote[];
  readonly rows: readonly string[];
  readonly bars: readonly [number, number];
  readonly spots: readonly [number, number];
}

const ELSEWHERE_KINDS: ReadonlySet<string> = new Set(ELSEWHERE);
const ENGINEER_KINDS: ReadonlySet<string> = new Set(STEEL_SAID_ENGINEER);

const isEngineer = (note: SteelMakerSaid): note is SteelSaidEngineer =>
  ENGINEER_KINDS.has(note.kind);

/** Notes of one kind that say different things stay apart: a different reason, part, edge or figure. */
export function steelSaidKeyOf(note: SteelMakerSaid): string {
  switch (note.kind) {
    case 'no_frame':
    case 'engineer':
    case 'cable_cannot':
    case 'cable_crosses':
      return `${note.kind}:${note.why}`;
    case 'no_size':
    case 'size_from':
      return `${note.kind}:${note.part}`;
    case 'joined_own':
      return `${note.kind}:${note.what}`;
    case 'beams_taken':
      return `${note.kind}:${note.m}`;
    case 'crosses':
      return `${note.kind}:${note.edge}`;
    case 'anchor_deep':
      return `${note.kind}:${note.of}`;
    default:
      return note.kind;
  }
}

/** Of two notes of one key, the one to say: the worst figure, or the sum where each counts its own. */
function worse(a: SteelMakerSaid, b: SteelMakerSaid): SteelMakerSaid {
  // Notes of one key are of one kind: `b` is read as `a`'s kind.
  const same = <K extends SteelMakerSaid['kind']>(_: Extract<SteelMakerSaid, { kind: K }>) =>
    b as Extract<SteelMakerSaid, { kind: K }>;
  switch (a.kind) {
    case 'bolt_deep':
    case 'anchor_deep':
      return same(a).mm > a.mm ? b : a;
    case 'anchor_edge':
    case 'purlins_touch':
    case 'ends_near':
      return same(a).mm < a.mm ? b : a;
    case 'purlin_off': {
      const other = same(a);
      return { ...a, n: a.n + other.n };
    }
    case 'grid_wide':
    case 'hang_long':
      return same(a).m > a.m ? b : a;
    case 'block_margin':
    case 'over_thing':
      return same(a).m < a.m ? b : a;
    case 'purlins_short':
      return same(a).n < a.n ? b : a;
    case 'no_rib': {
      const other = same(a);
      return { ...a, points: a.points + other.points, after: a.after + other.after };
    }
    case 'cable_anchors': {
      const other = same(a);
      return { ...a, anchors: a.anchors + other.anchors, ends: a.ends + other.ends };
    }
    default:
      return a;
  }
}

const NO_ROWS: ReadonlySet<string> = new Set();
/** What the rows a person marked *An engineer draws it* say instead of the frame's "cannot hold". */
const DRAWN: SteelSaidEngineer = { kind: 'engineer', why: 'drawn' };

/**
 * A table no frame holds — a cable frame's rows it cannot hold — whose every row a person marked
 * *An engineer draws it* (`steelRowsByEngineer`): its frame comes from their engineer.
 */
export const tableByEngineer = (
  table: Pick<SaidTable, 'notes' | 'rows'>,
  marked: ReadonlySet<string>,
): boolean =>
  marked.size > 0 &&
  table.rows.length > 0 &&
  table.notes.some((note) => note.kind === 'cable_cannot') &&
  table.rows.every((row) => marked.has(row));

/** Whether a table has no part at all. */
const bareOf = (table: Pick<SaidTable, 'bars' | 'spots'>): boolean =>
  table.bars[0] === table.bars[1] && table.spots[0] === table.spots[1];

interface Asked {
  rows: number[];
  roofs: Set<string>;
  bare: boolean;
}

/** The roof each panel row stands on, by the row's id. */
type RoofOf = (row: string) => string | undefined;

/** The roofs of a table's rows, among those named before. */
function addRoofs(roofs: Set<string>, table: Pick<SaidTable, 'rows'>, roofOf: RoofOf) {
  for (const row of table.rows) {
    const roof = roofOf(row);
    if (roof !== undefined) roofs.add(roof);
  }
}

/** A fact asked of a table: its row, its roofs, and whether the table stands bare for it. */
function addAsked(
  asked: Map<RoofAsked, Asked>,
  fact: RoofAsked,
  table: SaidTable,
  number: number,
  roofOf: RoofOf,
) {
  const now = asked.get(fact) ?? { rows: [], roofs: new Set(), bare: false };
  if (!now.rows.includes(number)) now.rows.push(number);
  addRoofs(now.roofs, table, roofOf);
  now.bare ||= bareOf(table);
  asked.set(fact, now);
}

interface Said {
  say: SteelMakerSaid;
  readonly rows: number[];
  readonly roofs: Set<string>;
}

/** A note said of a table: joined to the same note of the tables before it. */
function addSaid(
  said: Map<string, Said>,
  say: SteelMakerSaid,
  table: SaidTable,
  number: number,
  roofOf: RoofOf,
) {
  // A pergola's beams with no size: its sheet and the engineer's pergola line say it.
  if (say.kind === 'engineer' && say.why === 'beams') return;
  const key = steelSaidKeyOf(say);
  const now = said.get(key) ?? { say, rows: [], roofs: new Set<string>() };
  now.say = worse(now.say, say);
  if (!now.rows.includes(number)) now.rows.push(number);
  addRoofs(now.roofs, table, roofOf);
  said.set(key, now);
}

/**
 * The lines of the maker's notes, one a kind (and reason), each with the rows it is on, in the order
 * the tables first raise them. `roofOf` gives a panel row's roof; `marked` the rows a person marked
 * *An engineer draws it*, whose "cannot hold" is said as theirs (`tableByEngineer`).
 */
export function steelSaidOf(
  tables: readonly SaidTable[],
  roofOf: RoofOf,
  marked: ReadonlySet<string> = NO_ROWS,
): readonly SteelSaidNote[] {
  const asked = new Map<RoofAsked, Asked>();
  const said = new Map<string, Said>();
  tables.forEach((table, at) => {
    const drawn = tableByEngineer(table, marked);
    for (const note of table.notes) {
      if (ELSEWHERE_KINDS.has(note.kind)) continue;
      if (note.kind === 'asks') addAsked(asked, note.fact, table, at + 1, roofOf);
      else
        addSaid(
          said,
          drawn && note.kind === 'cable_cannot' ? DRAWN : (note as SteelMakerSaid),
          table,
          at + 1,
          roofOf,
        );
    }
  });
  return [
    ...[...asked].map(
      ([fact, { rows, roofs, bare }]): SteelSaidNote => ({
        kind: 'asked',
        fact,
        rows,
        roofs: [...roofs],
        bare,
      }),
    ),
    ...[...said.values()].map(
      ({ say, rows, roofs }): SteelSaidNote =>
        isEngineer(say)
          ? { kind: 'engineer', say, rows, roofs: [...roofs] }
          : { kind: 'said', say: say as SteelSaidPlain, rows, roofs: [...roofs] },
    ),
  ];
}
