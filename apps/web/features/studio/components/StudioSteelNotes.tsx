'use client';
import type { SteelRoofMoves, SteelScreen, SteelStormSaid } from '@raylinea/data/react';
import type {
  MeasurementSystem,
  SteelCardNote,
  SteelNoteAct,
  SteelNoteAnswer,
  SteelNoteKind,
} from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import type { Ref } from 'react';
import { StormSaid, stormActOf } from './StudioSteelStorm';
import { Working } from './StudioSteelTile';
import { useNoteLine, useNoteWhy } from './steel-note-line';

/** What the notes do: *Done*, and the engineer's list for the checker's marks. */
type NotesMoves = Pick<SteelScreen['moves'], 'close' | 'openOwn'>;

/** One glyph, one meaning, for each kind of note. */
const NOTE_GLYPH: Readonly<Record<SteelNoteKind, ShellGlyphName>> = {
  no_drill: 'blocked',
  hold: 'house',
  slab_has: 'blocked',
  weights: 'scales',
  no_steel: 'hammer',
  beams: 'columns',
  tall: 'steps',
  slab: 'measure',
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

/** An act a note's own button makes: what a press does, and how many panels no longer fit after it. */
interface NoteAct {
  readonly press: () => void;
  readonly off: number;
}
type SteelNoteActs = Readonly<Record<SteelNoteAct, NoteAct>>;

/** The act a note is answered by; none where its button opens a sheet, or it has no button. */
const actOf = (
  set: SteelNoteAnswer | null,
  acts: Readonly<Partial<Record<SteelNoteAnswer, NoteAct>>>,
): NoteAct | undefined => (set === null ? undefined : acts[set]);

/** What a note's own act costs, said beside it: nothing where every panel still fits. */
function offSaid(set: SteelNoteAnswer | null, acts: SteelNoteActs, words: StudioCanvasWords) {
  const off = actOf(set, acts)?.off ?? 0;
  return off > 0 ? [words.steel.rows.split.off(off)] : [];
}

/**
 * The button of a note a person answers: *Set it* for the floor's sheet or the question of the beams
 * below, *Choose a frame* for the card, *Change the feet* for theirs, *Show them* for points with no rib;
 * and *Split at the heat gap* and *Move them apart*, which change every row the note counts at once;
 * *Show* beside the checker's marks: the engineer's list, orange on the steel. Nothing for a note that
 * only says something, or for a reader who may not change the design.
 */
function SetIt({
  note,
  set,
  editable,
  moves,
  roofs,
  acts,
  words,
}: {
  note: SteelCardNote;
  /** Where it is answered; `null`: it only says something. */
  set: SteelNoteAnswer | null;
  editable: boolean;
  moves: NotesMoves;
  roofs: SteelRoofMoves;
  acts: SteelNoteActs;
  words: StudioCanvasWords;
}) {
  const show = note.kind === 'marked';
  const label = show
    ? words.steel.roofs.sheets.feet.show
    : set === null
      ? null
      : words.steel.noteSet[set];
  if (label === null || (!show && !editable)) return null;
  const act = actOf(set, acts);
  const press = () => {
    if (show) moves.openOwn('engineer');
    else if (act !== undefined) act.press();
    else roofs.setNote(note);
  };
  return (
    <span className="hg-steel-note-set">
      <Button variant="ghost" size="sm" onClick={press}>
        {label}
      </Button>
    </span>
  );
}

/**
 * Every note of the steel, the most serious first: what the app took as true, and
 * one plain line on what each means. A note a person answers has a button to the place it is set: the
 * floor's sheet and the questions come back here, the card and the feet's sheet do not; a note that only
 * says something has none. A storm fact not in stands over them, with *Try again* where it was not read and
 * *Site details* where the site has no district. *Done* closes them; the card or More comes back. While
 * their steel is made again its last notes stand, the quiet ring by the title; with none yet the title
 * waits in grey, never "0 notes".
 */
export function StudioSteelNotes({
  notes,
  keys,
  sets,
  coming,
  storm,
  moves,
  roofs,
  acts,
  editable,
  words,
  units,
  onSite,
  footRef,
}: {
  notes: readonly SteelCardNote[];
  /** Each note's own key, in the notes' order. */
  keys: readonly string[];
  /** Where each note is answered, in the notes' order. */
  sets: readonly (SteelNoteAnswer | null)[];
  /** Their steel is worked out again. */
  coming: boolean;
  storm: SteelStormSaid | null;
  moves: NotesMoves & Pick<SteelScreen['moves'], 'weatherAgain'>;
  roofs: SteelRoofMoves;
  /** What a note's own button does. */
  acts: SteelNoteActs;
  /** The reader may change the design: only then is a note set from here. */
  editable: boolean;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  /** Site details, where the district is set; `null` for a reader who may not change it. */
  onSite: (() => void) | null;
  footRef: Ref<HTMLElement> | null;
}) {
  const act = stormActOf(storm, { onAgain: moves.weatherAgain, onSite }, words);
  const lineOf = useNoteLine(words.steel, units);
  const whyOf = useNoteWhy(words.steel, units);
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
        {storm === null ? null : (
          <div className="hg-steel-hand-line hg-steel-hand-storm" role="status">
            <StormSaid storm={storm} act={act} words={words.steel} />
          </div>
        )}
        <ul className="hg-steel-notes">
          {notes.map((note, i) => (
            <li key={keys[i]} className="hg-steel-note">
              <ShellGlyph name={NOTE_GLYPH[note.kind]} size="md" tone="current" />
              <span className="hg-steel-note-said">
                <span className="hg-steel-note-line">{lineOf(note)}</span>
                <span className="hg-panels-line">
                  {[whyOf(note), ...offSaid(sets[i] ?? null, acts, words)].join(' ')}
                </span>
              </span>
              <SetIt
                note={note}
                set={sets[i] ?? null}
                editable={editable}
                moves={moves}
                roofs={roofs}
                acts={acts}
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
