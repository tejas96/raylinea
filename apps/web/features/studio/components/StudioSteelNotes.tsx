'use client';
import type { SteelRoofMoves, SteelScreen } from '@raylinea/data/react';
import type {
  MeasurementSystem,
  SteelCardNote,
  SteelNoteAnswer,
  SteelNoteKind,
} from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import type { Ref } from 'react';
import { Working } from './StudioSteelTile';
import { useNoteLine } from './steel-note-line';

/** What the notes do: *Done*, and the engineer's list for the checker's marks. */
type NotesMoves = Pick<SteelScreen['moves'], 'close' | 'openOwn'>;

/** One glyph, one meaning, for each kind of note. */
const NOTE_GLYPH: Readonly<Record<SteelNoteKind, ShellGlyphName>> = {
  no_drill: 'blocked',
  beams: 'columns',
  tall: 'steps',
  slab: 'ruler',
  cyclones: 'wind',
  blocks: 'grid',
  moved: 'move',
  stuck: 'alert-triangle',
  signed: 'pencil',
  not_made: 'minus-circle',
  floor_level: 'slab',
  coat: 'roller',
  asked: 'pin',
  engineer: 'clipboard',
  marked: 'alert-circle',
  said: 'info',
};

/**
 * *Set it* beside a note a person answers: the floor's sheet, or the question of the beams below;
 * *Show* beside the checker's marks: the engineer's list, orange on the steel. Nothing for a note that
 * only says something, or for a reader who may not change the design.
 */
function SetIt({
  note,
  set,
  editable,
  moves,
  roofs,
  words,
}: {
  note: SteelCardNote;
  /** Where it is answered; `null`: it only says something. */
  set: SteelNoteAnswer | null;
  editable: boolean;
  moves: NotesMoves;
  roofs: SteelRoofMoves;
  words: StudioCanvasWords;
}) {
  const show = note.kind === 'marked';
  if (!show && (!editable || set === null)) return null;
  return (
    <span className="hg-steel-note-set">
      <Button
        variant="ghost"
        size="sm"
        onClick={show ? () => moves.openOwn('engineer') : () => roofs.setNote(note)}
      >
        {show ? words.steel.roofs.sheets.feet.show : words.steel.noteSetIt}
      </Button>
    </span>
  );
}

/**
 * Every note of the steel, the most serious first: what the app took as true, and
 * one plain line on what each means. A note a person answers has *Set it*, which opens the place it is
 * set and comes back here; a note that only says something has none. *Done* closes them; the card or
 * More comes back. While their steel is made again its last notes stand, the quiet ring by the title;
 * with none yet the title waits in grey, never "0 notes".
 */
export function StudioSteelNotes({
  notes,
  keys,
  sets,
  coming,
  moves,
  roofs,
  editable,
  words,
  units,
  footRef,
}: {
  notes: readonly SteelCardNote[];
  /** Each note's own key, in the notes' order. */
  keys: readonly string[];
  /** Where each note is answered, in the notes' order. */
  sets: readonly (SteelNoteAnswer | null)[];
  /** Their steel is worked out again. */
  coming: boolean;
  moves: NotesMoves;
  roofs: SteelRoofMoves;
  /** The reader may change the design: only then is a note set from here. */
  editable: boolean;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  footRef: Ref<HTMLElement> | null;
}) {
  const lineOf = useNoteLine(words.steel, units);
  const waiting = coming && notes.length === 0;
  const title = words.steel.notesTitle(notes.length);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-sheet"
      data-part="steel-notes"
      aria-label={waiting ? words.steel.notesTook : title}
      aria-busy={coming}
    >
      <div className="hg-panels-page">
        <div className="hg-panels-head">
          <span className="hg-panels-names hg-steel-notes-head">
            {waiting ? (
              <span className="hg-panel-bone" />
            ) : (
              <span className="hg-panels-title">{title}</span>
            )}
            {coming ? <Working /> : null}
          </span>
        </div>
        <ul className="hg-steel-notes">
          {notes.map((note, i) => (
            <li key={keys[i]} className="hg-steel-note">
              <ShellGlyph name={NOTE_GLYPH[note.kind]} size="md" tone="current" />
              <span className="hg-steel-note-said">
                <span className="hg-steel-note-line">{lineOf(note)}</span>
                <span className="hg-panels-line">{words.steel.noteWhy(note)}</span>
              </span>
              <SetIt
                note={note}
                set={sets[i] ?? null}
                editable={editable}
                moves={moves}
                roofs={roofs}
                words={words}
              />
            </li>
          ))}
        </ul>
        <div className="hg-panels-foot">
          <span className="hg-panels-acts">
            <Button variant="primary" size="md" onClick={moves.close}>
              {words.steel.done}
            </Button>
          </span>
        </div>
      </div>
    </section>
  );
}
