import { STEEL_NOTE_SETS, type SteelCardNote, steelNoteIsSet } from './steel-notes';
import type { RoofAsked } from './steel-said';

/** The facts a frame stands on a start for that *The floor* asks of its roof. */
const FLOOR_FACTS: ReadonlySet<RoofAsked> = new Set<RoofAsked>([
  'rafters',
  'purlins',
  'purlin_kind',
  'slab_mm',
  'tile_mm',
]);

/** The facts the question of the ribs asks: how far apart they are, one tapped, and one lap of the sheet. */
const RIB_FACTS: ReadonlySet<RoofAsked> = new Set<RoofAsked>(['ribs', 'rib_at', 'laps']);

/**
 * Where a note is answered: the floor's sheet, the question of the beams below, the panel's frame height,
 * the question of the ribs (`rib`), the card at a roof's line, the feet's sheet, or the sheet of the
 * points with no rib; and the notes answered by their own button: `split`, its rows cut where a heat gap is
 * due, and `apart`, frames that stand too near end to end moved apart.
 */
export type SteelNoteAnswer =
  | 'floor'
  | 'beams'
  | 'frame'
  | 'rib'
  | 'card'
  | 'feet'
  | 'ribs'
  | SteelNoteAct;

/** The answers that are an act of the note's own button, and open nothing. */
export const STEEL_NOTE_ACTS = ['split', 'apart'] as const;
export type SteelNoteAct = (typeof STEEL_NOTE_ACTS)[number];
export const isSteelNoteAct = (set: SteelNoteAnswer | null): set is SteelNoteAct =>
  (STEEL_NOTE_ACTS as readonly (SteelNoteAnswer | null)[]).includes(set);

/** Where a fact the maker asks is said. */
function askedIn(fact: RoofAsked): SteelNoteAnswer | null {
  if (FLOOR_FACTS.has(fact)) return 'floor';
  if (RIB_FACTS.has(fact)) return 'rib';
  return fact === 'frame_mm' ? 'frame' : null;
}

/** Where a note is answered, or `null` for a note that only says something (`M22`). */
export function steelNoteSetOf(note: SteelCardNote): SteelNoteAnswer | null {
  switch (note.kind) {
    case 'asked':
      return askedIn(note.fact);
    case 'no_steel':
      return 'card';
    case 'engineer':
      return note.say.kind === 'no_rib' ? 'ribs' : null;
    case 'said':
      if (note.say.kind === 'beams_taken') return 'beams';
      if (note.say.kind === 'ends_near') return 'apart';
      return note.say.kind === 'run_long' ? 'split' : null;
    case 'hold':
      return note.fits ? 'card' : null;
    // A hanger bolt holds a rail: no foot of the sheet can take its place.
    case 'slab_has':
      return note.cast ? 'feet' : null;
    default:
      return steelNoteIsSet(note.kind) ? STEEL_NOTE_SETS[note.kind] : null;
  }
}
