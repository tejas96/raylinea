import { TALL_FRAME_M } from './panel-holds';
import type { KnownHold } from './panel-layout';
import type { PanelHold } from './panels';
import type { RoofName } from './roof-names';
import type { SteelFloor } from './steel';
import type { SteelFault } from './steel-checked';
import { type SteelMarked, steelMarkedOf } from './steel-marked-worst';
import { type SteelSaidNote, steelSaidKeyOf } from './steel-notes-said';
import type { CodeWindRange } from './weather-shown';

/**
 * What the Structure step's card says beside its frames: one note a fact a person
 * should know, the most serious first. None says strong, safe or enough; none turns the yes off.
 */

/**
 * The notes in the order they stand, the most serious first. The kinds a later part of the step
 * finds (an asbestos sheet, the storms of the place, a frame signed for less) keep their place here.
 */
export const STEEL_NOTE_ORDER = [
  /** Asbestos: do not drill. */
  'no_drill',
  /** Rows held in a way their roof does not take. */
  'hold',
  /** Feet that go into a slab with cables or hollows. */
  'slab_has',
  /** A frame held by weight alone, its weights not given. */
  'weights',
  /** Rows with no steel whose roof takes a frame. */
  'no_steel',
  /** Where the beams are, under tall frames. */
  'beams',
  /** Where the purlins and the rafters are, what the purlins are: what a frame stands on a start for. */
  'asked',
  /** Over 2 m an engineer draws the frame. */
  'tall',
  /** What the maker says an engineer decides or draws, or leaves with no steel. */
  'engineer',
  /** Places the checker marked on the steel. */
  'marked',
  /** A slab's thickness is not known where bolts, or a tied block's bars, go into it. */
  'slab',
  /** Cyclones passed near here, or the code's wind is high: how the blocks stand on the slab. */
  'cyclones',
  /** What the blocks put on the roof. */
  'blocks',
  /** Lines of legs moved off a thing on the roof. */
  'moved',
  /** Legs that found no free place. */
  'stuck',
  /** The rest the maker says of the steel, each with what to do. */
  'said',
  /** A company's frame was signed for less than this roof asks. */
  'signed',
  /** Rows the step makes no steel for yet. */
  'not_made',
  /** The floor is taken as level. */
  'floor_level',
  /** Paint or a waterproof coat, not known, under blocks. */
  'coat',
] as const;
export type SteelNoteKind = (typeof STEEL_NOTE_ORDER)[number];

/** What the design's own steel leaves to put right, read off the design alone (`steelLooksOf`). */
export type SteelLookNote =
  /** `roof`: the first of theirs that takes a frame (`fits`), else the first. */
  | {
      readonly kind: 'hold';
      readonly hold: KnownHold;
      readonly rows: number;
      readonly roof: string;
      readonly fits: boolean;
    }
  | { readonly kind: 'weights' }
  /** `roof`: the first row's. */
  | { readonly kind: 'no_steel'; readonly rows: number; readonly roof: string };

/**
 * The notes to put right before the step is done: while one stands, the step list keeps the step's dot
 * and does not mark it done. Nothing is locked by them.
 */
const TO_LOOK: Readonly<Partial<Record<SteelNoteKind, true>>> = {
  hold: true,
  weights: true,
  no_steel: true,
  slab_has: true,
} satisfies Record<SteelLookNote['kind'] | 'slab_has', true>;

/** A note of rows that have no steel, or lack a rail, until the person answers it or moves them. */
const waitsForSteel = (note: SteelCardNote): boolean =>
  note.kind === 'asked'
    ? note.bare
    : note.kind === 'engineer' && (note.say.kind === 'no_rib' || note.say.kind === 'no_support');

/** How many of a steel's notes are to put right. */
export const steelNotesToLook = (notes: readonly SteelCardNote[]): number =>
  notes.filter((note) => TO_LOOK[note.kind] === true || waitsForSteel(note)).length;

/** A note of the card, with the numbers it says. */
export type SteelCardNote =
  | SteelLookNote
  /** Feet drilled into a slab with cables or hollows; `cast`: a block can take the place of each. */
  | { readonly kind: 'slab_has'; readonly feet: number; readonly cast: boolean }
  | ({ readonly kind: 'beams' } & SteelNoteRoofs)
  | { readonly kind: 'tall'; readonly rows: number }
  | ({ readonly kind: 'slab' } & SteelNoteRoofs)
  | { readonly kind: 'blocks'; readonly count: number; readonly kg: number }
  | { readonly kind: 'moved'; readonly lines: number }
  | { readonly kind: 'stuck'; readonly legs: number }
  | { readonly kind: 'not_made'; readonly rows: number }
  | ({ readonly kind: 'floor_level' } & SteelNoteRoofs)
  | ({ readonly kind: 'coat' } & SteelNoteRoofs)
  | SteelStormNote
  /** The worst place the checker marked on the steel, and how many more: the engineer's list names each. */
  | ({ readonly kind: 'marked' } & SteelMarked)
  /** What the maker said of its tables (`steel-notes-said.ts`). */
  | SteelSaidNote;

/** A roof a note is open on, with its name where the design has several. */
export interface SteelNoteRoof {
  readonly id: string;
  readonly name: RoofName | null;
}

/** The roofs a note of the floor is open on, in the design's order: its *Set it* opens the first. */
interface SteelNoteRoofs {
  readonly roofs: readonly [SteelNoteRoof, ...SteelNoteRoof[]];
}

/** Why block feet start tied: cyclones passed within 100 km, or the code's wind. */
export type SteelTiedWhy =
  | { readonly kind: 'storms' }
  | ({ readonly kind: 'wind' } & CodeWindRange);

/** The blocks a steel stands on, by whether they are tied to the slab. */
export interface SteelBlockFeet {
  readonly plain: number;
  readonly tied: number;
  /** Each plain block may be tied: none stands on a slab nothing is drilled into. */
  readonly canTie: boolean;
}

/** High wind at the place, and the blocks as they stand; `start`: a steel offered, before its yes. */
export interface SteelStormNote extends SteelBlockFeet {
  readonly kind: 'cyclones';
  readonly why: SteelTiedWhy;
  readonly start: boolean;
}

/**
 * A storm fact block feet start from that the place's weather does not know once its asking is done:
 * the site has no district, so no code wind; the code names no wind for it; or the cyclones near it.
 * Feet then start plain, and the step says which fact was missing.
 */
export type SteelStormUnknown = 'district' | 'wind' | 'cyclones';

/** A cubic metre of the concrete a block is cast of, in kg. */
export const CONCRETE_KG_M3 = 2_400;
/** The blocks' (or caps') weight on the roof, whole kilos, from their concrete summed first. */
export const concreteKgOf = (m3: number): number => Math.round(m3 * CONCRETE_KG_M3);
/** A row of panels as the notes read it. */
interface NoteRow {
  readonly roof: string;
  readonly hold: PanelHold;
  readonly lowM: number;
  /** Its roof's floor is a slab (`roofOnSlab`): what is asked of a slab is asked of no sheet or tiles. */
  readonly slab: boolean;
  /** A foot of its table, as made, goes into that slab (`footReachOf`): a hand may give one leg another. */
  readonly reaches: boolean;
}

/** What the notes are worked out from: the rows with steel, what a person said of the floors, the steel made. */
export interface SteelNotesInput {
  readonly rows: readonly (NoteRow & {
    /** The row that leads its table (`steelTablesOf`): the rows of one table are said as one. */
    readonly table: string;
  })[];
  readonly floors: readonly SteelFloor[];
  /** A roof's name; `null` for the only roof of a design, which needs none. */
  readonly nameOf: (roof: string) => RoofName | null;
  /** Blocks the steel stands on, and their concrete. */
  readonly blocks: { readonly count: number; readonly concreteM3: number };
  /** Lines of legs the maker moved off a thing, and legs with no free place. */
  readonly moved: number;
  readonly stuck: number;
  /** Tables of the design no maker of this build makes, and rows whose roof takes no frame. */
  readonly notMade: number;
  /** What the design's own steel leaves to put right (`steelLooksOf`); none for a steel on offer. */
  readonly looks: readonly SteelLookNote[];
  /** Whether the steel stands in the design, or is on offer. */
  readonly stands: boolean;
  /** Why block feet start tied here; absent: they start plain. */
  readonly tied?: SteelTiedWhy;
  readonly blockFeet: SteelBlockFeet;
  /** What the maker said of its tables, as lines (`steelSaidOf`). */
  readonly said: readonly SteelSaidNote[];
  /** What the checker marked on the steel. */
  readonly faults: readonly SteelFault[];
}

/**
 * A note's place among the notes; too little head room hurts a person, so it stands before all but
 * asbestos, and what leaves rows with no steel stands with the rows that have none.
 */
function rank(note: SteelCardNote): number {
  if (note.kind === 'marked' && note.worst.fault.kind === 'head_room')
    return STEEL_NOTE_ORDER.indexOf('no_drill');
  return STEEL_NOTE_ORDER.indexOf(waitsForSteel(note) ? 'no_steel' : note.kind);
}

/** A note's own key among the notes: its kind, and for the maker's lines what they say. */
export function steelNoteKeyOf(note: SteelCardNote): string {
  if (note.kind === 'asked') return `asked:${note.fact}`;
  if (note.kind === 'hold') return `hold:${note.hold}`;
  if (note.kind === 'slab_has') return `slab_has:${note.cast ? 'legs' : 'hangers'}`;
  if (note.kind === 'engineer' || note.kind === 'said')
    return `${note.kind}:${steelSaidKeyOf(note.say)}`;
  return note.kind;
}

/** A row an engineer draws: its low edge stands over 2 m, however it is held. */
const tallRow = (row: NoteRow): boolean => row.lowM > TALL_FRAME_M;

/**
 * The notes answered in one place whatever they say: the floor's sheet (its fall, its slab, its coat),
 * or the question of the beams below. `steelNoteSetOf` (`steel-note-answer.ts`) adds
 * those whose place depends on what they say.
 */
export const STEEL_NOTE_SETS = {
  beams: 'beams',
  slab: 'floor',
  floor_level: 'floor',
  coat: 'floor',
} as const satisfies Partial<Record<SteelNoteKind, 'floor' | 'beams'>>;
export type SteelNoteSet = keyof typeof STEEL_NOTE_SETS;

/** Whether a note is one of `STEEL_NOTE_SETS`. */
export const steelNoteIsSet = (kind: SteelNoteKind): kind is SteelNoteSet =>
  Object.hasOwn(STEEL_NOTE_SETS, kind);

/** What each note a person answers leaves open on a row's floor. */
const OPEN_ON: Readonly<
  Record<SteelNoteSet, (row: NoteRow, floor: SteelFloor | undefined) => boolean>
> = {
  beams: (row, floor) => row.slab && tallRow(row) && floor?.beams === undefined,
  slab: (row, floor) => row.slab && row.reaches && floor?.slabMm === undefined,
  // A row lying on its roof follows the roof's own slope: only frames on a floor ask its fall.
  floor_level: (row, floor) => row.slab && row.hold !== 'flat_on' && floor?.fallIn === undefined,
  coat: (row, floor) => row.slab && row.hold === 'blocks' && floor?.coat === undefined,
};

/** The notes a person answers on a roof's floor, each naming the roofs it is still open on. */
function floorNotes({ rows, floors, nameOf }: SteelNotesInput): SteelCardNote[] {
  const kinds = Object.keys(OPEN_ON) as SteelNoteSet[];
  return kinds.flatMap((kind): SteelCardNote[] => {
    const open = rows.filter((row) =>
      OPEN_ON[kind](
        row,
        floors.find((floor) => floor.on === row.roof),
      ),
    );
    const ids = [...new Set(open.map((row) => row.roof))];
    const [first, ...rest] = ids.map((id): SteelNoteRoof => ({ id, name: nameOf(id) }));
    return first === undefined ? [] : [{ kind, roofs: [first, ...rest] }];
  });
}

/**
 * The feet of the design's own steel that go into a slab with cables or hollows, counted over its tables:
 * those a block can take the place of, and the hanger bolts, each a note.
 */
function drilledNotes(faults: readonly SteelFault[]): SteelCardNote[] {
  const drilled = faults.filter((fault) => fault.kind === 'slab_has');
  return [true, false].flatMap((cast): SteelCardNote[] => {
    const own = drilled.filter((fault) => fault.cast === cast);
    if (own.length === 0) return [];
    return [{ kind: 'slab_has', feet: own.reduce((sum, { feet }) => sum + feet, 0), cast }];
  });
}

/** How the blocks stand where the wind is high; nothing to say of a steel with none. */
function stormNote({ tied, blockFeet, stands }: SteelNotesInput): SteelCardNote[] {
  if (tied === undefined || blockFeet.plain + blockFeet.tied === 0) return [];
  return [{ kind: 'cyclones', why: tied, ...blockFeet, start: !stands }];
}

/** How many tables these rows are. */
const tablesIn = (rows: SteelNotesInput['rows']): number =>
  new Set(rows.map(({ table }) => table)).size;

/** Every note of the steel, the most serious first. */
export function steelNotesOf(input: SteelNotesInput): readonly SteelCardNote[] {
  const { rows, blocks } = input;
  const tall = rows.filter(tallRow);
  const floor = floorNotes(input);
  const notes: SteelCardNote[] = [
    ...input.looks,
    ...(input.stands ? drilledNotes(input.faults) : []),
    ...stormNote(input),
    ...floor,
  ];
  if (tall.length > 0) notes.push({ kind: 'tall', rows: tablesIn(tall) });
  if (blocks.count > 0) {
    notes.push({ kind: 'blocks', count: blocks.count, kg: concreteKgOf(blocks.concreteM3) });
  }
  if (input.moved > 0) notes.push({ kind: 'moved', lines: input.moved });
  if (input.stuck > 0) notes.push({ kind: 'stuck', legs: input.stuck });
  if (input.notMade > 0) notes.push({ kind: 'not_made', rows: input.notMade });
  const marked = steelMarkedOf(input.faults, input.said);
  if (marked !== null) notes.push({ kind: 'marked', ...marked });
  // A slab's thickness the maker waits on says the slab note's own words once.
  const slab = floor.some(({ kind }) => kind === 'slab');
  notes.push(
    ...input.said.filter((note) => !(slab && note.kind === 'asked' && note.fact === 'slab_mm')),
  );
  return notes.sort((a, b) => rank(a) - rank(b));
}
