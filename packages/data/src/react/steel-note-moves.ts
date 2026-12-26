import {
  type CardLine,
  cardLinesOf,
  type ReadyAsk,
  type SteelCardNote,
  type SteelStepEvent,
  type StudioDocument,
  steelNoteIsSet,
  steelNoteRows,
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

/** The rows a note speaks of, as they stand in the design now, and what was said of their floors. */
function noteRowsOf(document: StudioDocument) {
  return {
    rows: (document.panels?.rows ?? []).map((row) => ({
      roof: row.on,
      hold: row.hold,
      lowM: row.low.metres,
    })),
    floors: document.steel?.floors ?? [],
  };
}

/** The roof a note a person answers is about: an asked fact's first roof, else its first row's. */
function noteRoofOf(document: StudioDocument, note: SteelCardNote): string | undefined {
  if (note.kind === 'asked') return note.roofs[0];
  if (note.kind === 'hold' || note.kind === 'no_steel') return note.roof;
  return steelNoteIsSet(note.kind)
    ? steelNoteRows(note.kind, noteRowsOf(document))[0]?.roof
    : undefined;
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
  // A split is the note's own act (`splitLong`): it opens nothing.
  if (document === null || set === null || set === 'split') return;
  if (set === 'feet') return drilledOpened(context);
  if (set === 'ribs') return dispatch({ type: 'open_frame', frame: 'ribs' });
  const roof = noteRoofOf(document, note);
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
