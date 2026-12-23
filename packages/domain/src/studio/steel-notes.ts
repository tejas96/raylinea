import type { PanelHold } from './panels';
import type { SteelFloor } from './steel';
import type { SteelFault } from './steel-checked';
import { type SteelMarked, steelMarkedOf } from './steel-marked-worst';
import type { SteelSaidNote } from './steel-notes-said';
import type { RoofAsked } from './steel-said';

/**
 * What the Structure step's card says beside its frames (`T-M05-005`): one note a fact a person
 * should know, the most serious first. None says strong, safe or enough; none turns the yes off.
 */

/**
 * The notes in the order they stand, the most serious first. The kinds a later part of the step
 * finds (an asbestos sheet, the storms of the place, a frame signed for less) keep their place here.
 */
export const STEEL_NOTE_ORDER = [
  /** Asbestos: do not drill. */
  'no_drill',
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
  /** Cyclones passed near here, or the code's wind is high. */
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

/** A note of the card, with the numbers it says. */
export type SteelCardNote =
  | { readonly kind: 'beams'; readonly rows: number }
  | { readonly kind: 'tall'; readonly rows: number }
  | { readonly kind: 'slab'; readonly roofs: number }
  | { readonly kind: 'blocks'; readonly count: number; readonly kg: number }
  | { readonly kind: 'moved'; readonly lines: number }
  | { readonly kind: 'stuck'; readonly legs: number }
  | { readonly kind: 'not_made'; readonly rows: number }
  | { readonly kind: 'floor_level' }
  | { readonly kind: 'coat' }
  /** Block feet start tied into the slab: a cyclone passed near, or the code's wind is this high. */
  | { readonly kind: 'cyclones'; readonly why: SteelTiedWhy }
  /** The worst place the checker marked on the steel, and how many more: the engineer's list names each (`E25`). */
  | ({ readonly kind: 'marked' } & SteelMarked)
  /** What the maker said of its tables (`steel-notes-said.ts`). */
  | SteelSaidNote;

/** Why block feet start tied: cyclones passed within 100 km, or the code's wind, in km/h. */
export type SteelTiedWhy =
  | { readonly kind: 'storms' }
  | { readonly kind: 'wind'; readonly kmh: number };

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

/** What the notes are worked out from: the rows with steel, what a person said of the floors, the steel made. */
export interface SteelNotesInput {
  readonly rows: readonly {
    readonly roof: string;
    readonly hold: PanelHold;
    readonly lowM: number;
  }[];
  readonly floors: readonly SteelFloor[];
  /** Blocks the steel stands on, and their concrete. */
  readonly blocks: { readonly count: number; readonly concreteM3: number };
  /** Lines of legs the maker moved off a thing, and legs with no free place. */
  readonly moved: number;
  readonly stuck: number;
  /** Rows of the design no maker of this build makes. */
  readonly notMade: number;
  /** Block feet start tied, and why; absent: they start plain. */
  readonly tied?: SteelTiedWhy;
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
  if (note.kind === 'engineer' || note.kind === 'said') {
    const say = note.say;
    const why = 'why' in say ? say.why : 'part' in say ? say.part : '';
    return `${note.kind}:${say.kind}:${why}`;
  }
  return note.kind;
}

type NoteRow = SteelNotesInput['rows'][number];

/** A row an engineer draws: walked under, or standing over 2 m. */
const tallRow = (row: NoteRow): boolean => row.hold === 'walk_under' || row.lowM > TALL_FRAME_M;

/**
 * The notes a person answers, and where: the floor's sheet (its fall, its slab, its coat), or the
 * question of the beams below. The rest only say something (`M22`): they have no *Set it*.
 */
export const STEEL_NOTE_SETS = {
  beams: 'beams',
  slab: 'floor',
  floor_level: 'floor',
  coat: 'floor',
} as const satisfies Partial<Record<SteelNoteKind, 'floor' | 'beams'>>;
export type SteelNoteSet = keyof typeof STEEL_NOTE_SETS;

/** Whether a note may be answered by a person: it has a *Set it*. */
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

/** Where a note is answered: the floor's sheet, the question of the beams below, or the panel's frame height. */
export type SteelNoteAnswer = 'floor' | 'beams' | 'frame';

/** Where a note is answered, or `null` for a note that only says something (`M22`). */
export function steelNoteSetOf(note: SteelCardNote): SteelNoteAnswer | null {
  if (note.kind === 'asked')
    return FLOOR_FACTS.has(note.fact) ? 'floor' : note.fact === 'frame_mm' ? 'frame' : null;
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
export function steelNoteRows(
  kind: SteelNoteSet,
  input: Pick<SteelNotesInput, 'rows' | 'floors'>,
): readonly NoteRow[] {
  const open = OPEN_ON[kind];
  return input.rows.filter((row) =>
    open(
      row,
      input.floors.find((floor) => floor.on === row.roof),
    ),
  );
}

/** Every note of the steel, the most serious first. */
export function steelNotesOf(input: SteelNotesInput): readonly SteelCardNote[] {
  const { rows, blocks } = input;
  const tall = rows.filter(tallRow);
  const beamsUnknown = steelNoteRows('beams', input);
  const slabUnknown = new Set(steelNoteRows('slab', input).map((row) => row.roof));
  const level = steelNoteRows('floor_level', input).length > 0;
  const coatUnknown = steelNoteRows('coat', input).length > 0;
  const notes: SteelCardNote[] = [];
  if (beamsUnknown.length > 0) notes.push({ kind: 'beams', rows: beamsUnknown.length });
  if (tall.length > 0) notes.push({ kind: 'tall', rows: tall.length });
  if (slabUnknown.size > 0) notes.push({ kind: 'slab', roofs: slabUnknown.size });
  if (input.tied !== undefined && rows.some((row) => row.hold === 'blocks')) {
    notes.push({ kind: 'cyclones', why: input.tied });
  }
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
