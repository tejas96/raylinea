import type { KnownHold } from './panel-layout';
import type { PanelHold } from './panels';
import type { SteelFloor } from './steel';
import type { SteelFault } from './steel-checked';
import { type SteelMarked, steelMarkedOf } from './steel-marked-worst';
import type { SteelSaidNote } from './steel-notes-said';
import type { RoofAsked } from './steel-said';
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
  /** A slab's thickness is not known where bolts go into it. */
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

/** How many of a steel's notes are to put right. */
export const steelNotesToLook = (notes: readonly { readonly kind: SteelNoteKind }[]): number =>
  notes.filter(({ kind }) => TO_LOOK[kind] === true).length;

/** A note of the card, with the numbers it says. */
export type SteelCardNote =
  | SteelLookNote
  /** Feet drilled into a slab with cables or hollows; `cast`: a block can take the place of each. */
  | { readonly kind: 'slab_has'; readonly feet: number; readonly cast: boolean }
  | { readonly kind: 'beams'; readonly rows: number }
  | { readonly kind: 'tall'; readonly rows: number }
  | { readonly kind: 'slab'; readonly roofs: number }
  | { readonly kind: 'blocks'; readonly count: number; readonly kg: number }
  | { readonly kind: 'moved'; readonly lines: number }
  | { readonly kind: 'stuck'; readonly legs: number }
  | { readonly kind: 'not_made'; readonly rows: number }
  | { readonly kind: 'floor_level' }
  | { readonly kind: 'coat' }
  | SteelStormNote
  /** The worst place the checker marked on the steel, and how many more: the engineer's list names each (`E25`). */
  | ({ readonly kind: 'marked' } & SteelMarked)
  /** What the maker said of its tables (`steel-notes-said.ts`). */
  | SteelSaidNote;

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
/** Over this free height under the panels an engineer draws the frame. */
export const TALL_FRAME_M = 2;

/** A row of panels as the notes read it. */
interface NoteRow {
  readonly roof: string;
  readonly hold: PanelHold;
  readonly lowM: number;
}

/** What the notes are worked out from: the rows with steel, what a person said of the floors, the steel made. */
export interface SteelNotesInput {
  readonly rows: readonly (NoteRow & {
    /** The row that leads its table (`steelTablesOf`): the rows of one table are said as one. */
    readonly table: string;
  })[];
  readonly floors: readonly SteelFloor[];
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

/** A note's place among the notes; too little head room hurts a person, so it stands before all but asbestos. */
const rank = (note: SteelCardNote): number =>
  note.kind === 'marked' && note.worst.kind === 'head_room'
    ? STEEL_NOTE_ORDER.indexOf('no_drill')
    : STEEL_NOTE_ORDER.indexOf(note.kind);

/** A note's own key among the notes: its kind, and for the maker's lines what they say. */
export function steelNoteKeyOf(note: SteelCardNote): string {
  if (note.kind === 'asked') return `asked:${note.fact}`;
  if (note.kind === 'hold') return `hold:${note.hold}`;
  if (note.kind === 'slab_has') return `slab_has:${note.cast ? 'legs' : 'hangers'}`;
  if (note.kind === 'engineer' || note.kind === 'said') {
    const say = note.say;
    const why = 'why' in say ? say.why : 'part' in say ? say.part : '';
    return `${note.kind}:${say.kind}:${why}`;
  }
  return note.kind;
}

/** A row an engineer draws: walked under, or standing over 2 m. */
const tallRow = (row: NoteRow): boolean => row.hold === 'walk_under' || row.lowM > TALL_FRAME_M;

/**
 * The notes answered in one place whatever they say: the floor's sheet (its fall, its slab, its coat),
 * or the question of the beams below. `steelNoteSetOf` adds those whose place depends on what they say.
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

/** The facts a frame stands on a start for that *The floor* asks of its roof. */
const FLOOR_FACTS: ReadonlySet<RoofAsked> = new Set<RoofAsked>([
  'rafters',
  'ribs',
  'rib_at',
  'laps',
  'purlins',
  'purlin_kind',
  'slab_mm',
  'tile_mm',
]);

/**
 * Where a note is answered: the floor's sheet, the question of the beams below, the panel's frame height,
 * the card at a roof's line, or the feet's sheet.
 */
export type SteelNoteAnswer = 'floor' | 'beams' | 'frame' | 'card' | 'feet';

/** Where a note is answered, or `null` for a note that only says something (`M22`). */
export function steelNoteSetOf(note: SteelCardNote): SteelNoteAnswer | null {
  if (note.kind === 'asked')
    return FLOOR_FACTS.has(note.fact) ? 'floor' : note.fact === 'frame_mm' ? 'frame' : null;
  if (note.kind === 'no_steel') return 'card';
  if (note.kind === 'hold') return note.fits ? 'card' : null;
  // A hanger bolt holds a rail: no foot of the sheet can take its place.
  if (note.kind === 'slab_has') return note.cast ? 'feet' : null;
  return steelNoteIsSet(note.kind) ? STEEL_NOTE_SETS[note.kind] : null;
}

/** What each note a person answers leaves open on a row's floor. */
const OPEN_ON: Readonly<
  Record<SteelNoteSet, (row: NoteRow, floor: SteelFloor | undefined) => boolean>
> = {
  beams: (row, floor) => tallRow(row) && floor?.beams === undefined,
  slab: (row, floor) => row.hold === 'bolted' && floor?.slabMm === undefined,
  // A row lying on its roof follows the roof's own slope: only frames on a floor ask its fall.
  floor_level: (row, floor) => row.hold !== 'flat_on' && floor?.fallIn === undefined,
  coat: (row, floor) => row.hold === 'blocks' && floor?.coat === undefined,
};

/** The rows a note a person answers is about, in the design's order: its *Set it* opens the first. */
export function steelNoteRows<Row extends NoteRow>(
  kind: SteelNoteSet,
  input: { readonly rows: readonly Row[]; readonly floors: readonly SteelFloor[] },
): readonly Row[] {
  const floorOf = (row: Row) => input.floors.find((floor) => floor.on === row.roof);
  return input.rows.filter((row) => OPEN_ON[kind](row, floorOf(row)));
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
  const beamsUnknown = steelNoteRows('beams', input);
  const slabUnknown = new Set(steelNoteRows('slab', input).map((row) => row.roof));
  const level = steelNoteRows('floor_level', input).length > 0;
  const coatUnknown = steelNoteRows('coat', input).length > 0;
  const notes: SteelCardNote[] = [
    ...input.looks,
    ...(input.stands ? drilledNotes(input.faults) : []),
    ...stormNote(input),
  ];
  if (beamsUnknown.length > 0) notes.push({ kind: 'beams', rows: tablesIn(beamsUnknown) });
  if (tall.length > 0) notes.push({ kind: 'tall', rows: tablesIn(tall) });
  if (slabUnknown.size > 0) notes.push({ kind: 'slab', roofs: slabUnknown.size });
  if (blocks.count > 0) {
    notes.push({ kind: 'blocks', count: blocks.count, kg: concreteKgOf(blocks.concreteM3) });
  }
  if (input.moved > 0) notes.push({ kind: 'moved', lines: input.moved });
  if (input.stuck > 0) notes.push({ kind: 'stuck', legs: input.stuck });
  if (input.notMade > 0) notes.push({ kind: 'not_made', rows: input.notMade });
  if (level) notes.push({ kind: 'floor_level' });
  if (coatUnknown) notes.push({ kind: 'coat' });
  const marked = steelMarkedOf(input.faults, input.said);
  if (marked !== null) notes.push({ kind: 'marked', ...marked });
  // A slab's thickness the maker waits on says the slab note's own words once.
  const slab = slabUnknown.size > 0;
  notes.push(
    ...input.said.filter((note) => !(slab && note.kind === 'asked' && note.fact === 'slab_mm')),
  );
  return notes.sort((a, b) => rank(a) - rank(b));
}
