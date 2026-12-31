import {
  type CardLine,
  cardLinesOf,
  isSteelNoteAct,
  type ReadyAsk,
  type SteelCardNote,
  type SteelStepEvent,
  type StudioDocument,
  steelNoteSetOf,
} from '@raylinea/domain';
import type { SteelAnswer } from '@raylinea/domain/studio-kernel';
import { type CardSource, cardFactsOf } from './steel-card-steels';
import { drilledPickOf } from './steel-joints-of';

/** Where a note's button goes: the sheet, the question or the card it is answered in, on its roof. */

interface NoteContext {
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly document: () => StudioDocument | null;
  readonly source: () => CardSource;
  readonly setFloorRoof: (roof: string) => void;
  readonly standing: () => SteelAnswer | null;
}

/** The roof a note a person answers is about, the first where it is about several. */
function noteRoofOf(note: SteelCardNote): string | undefined {
  if (note.kind === 'asked' || note.kind === 'said' || note.kind === 'engineer')
    return note.roofs[0];
  if (note.kind === 'hold' || note.kind === 'no_steel') return note.roof;
  return 'roofs' in note ? note.roofs[0].id : undefined;
}

/** The feet's sheet on a foot that goes into a slab with cables, over the feet its note counts. */
function drilledOpened({ dispatch, standing, document }: NoteContext) {
  const drilled = drilledPickOf(standing(), document());
  if (drilled === null) return;
  dispatch({ type: 'open_feet', pick: drilled.pick, fromPart: false });
  dispatch({ type: 'scope', scope: drilled.scope });
}

/** The question a note is answered by, of those with neither a sheet nor the card. */
const askOf = (set: 'frame' | 'beams' | 'rib', line: CardLine): ReadyAsk => {
  if (set !== 'rib') return set === 'frame' ? 'frame_mm' : 'beams';
  return line.material === 'standing_seam' ? 'seams' : 'ribs';
};

/** The place a note is answered, opened on the roof it is about. */
export function noteSet(context: NoteContext, note: SteelCardNote) {
  const { dispatch } = context;
  const document = context.document();
  const set = steelNoteSetOf(note);
  // A split and a move apart are the note's own acts (`splitLong`, `moveApart`): they open nothing.
  if (document === null || set === null || isSteelNoteAct(set)) return;
  if (set === 'feet') return drilledOpened(context);
  if (set === 'ribs') return dispatch({ type: 'open_frame', frame: 'ribs' });
  const roof = noteRoofOf(note);
  if (roof === undefined) return;
  if (set === 'floor') {
    context.setFloorRoof(roof);
    dispatch({ type: 'open_floor' });
    return;
  }
  const lines = cardLinesOf(document, cardFactsOf(context.source(), document));
  const line = lines.find((each) => each.roofIds.includes(roof));
  if (line === undefined) return;
  if (set === 'card') {
    dispatch({ type: 'open_card' });
    dispatch({ type: 'open_line', line: line.key });
    return;
  }
  dispatch({ type: 'open_ask', line: line.key, ask: askOf(set, line) });
}
