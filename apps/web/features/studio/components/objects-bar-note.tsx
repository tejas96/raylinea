'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type {
  ObjectLengthShown,
  ObjectShown,
  SteadyStudio,
  StudioScreen,
} from '@raylinea/data/react';
import type { GroundPoint, GuideSpan } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, useFormat } from '@raylinea/ui';
import { type ReactNode, type RefObject, useMemo, useState } from 'react';
import { type ObjectsOverlayNodes, objectsOverlayNodes } from './objects-overlay-nodes';

/** One note as the foot's bar takes it (`StudioBarViews.tsx`'s candidate). */
export interface ObjectsNoteCandidate {
  readonly tone: 'info' | 'warning';
  readonly line: TranslatedText;
  readonly act?: { readonly label: TranslatedText; readonly onPress: () => void };
  readonly chips?: ReactNode;
  readonly onClose?: () => void;
  readonly fades?: boolean;
  /** It says why an act just pressed did nothing: over the pill or the sheet in hand, before a warning. */
  readonly answers?: boolean;
}

/**
 * A thing put here that a leg of the steel now stands on: said once with *Look*,
 * which opens Structure where the leg shows; a steel that could not be made to check it, with *Try
 * again*. × says it is seen. Behind every note of the step's own.
 */
function feetCandidate(
  studio: SteadyStudio,
  words: StudioCanvasWords,
): ObjectsNoteCandidate | null {
  const feet = studio.objectsFeet;
  if (feet === null) return null;
  const said = words.steel.ask.feet;
  const thing = words.objectKind(feet.what);
  return feet.kind === 'failed'
    ? {
        tone: 'warning',
        line: said.failed(thing),
        act: { label: words.steel.retry, onPress: feet.again },
        onClose: feet.seen,
      }
    : {
        tone: 'warning',
        line: said.line(feet.legs, feet.hand, thing),
        act: { label: said.look, onPress: feet.look },
        onClose: feet.seen,
      };
}

/** *Old solar panels* beside what the finder says: it places them, as they lie too flat to be found. */
const oldPanelsChip = ({ objects }: SteadyStudio, words: StudioCanvasWords) => (
  <Button variant="secondary" size="sm" onClick={() => objects.moves.pickKind('old_panels')}>
    {words.objectKind('old_panels')}
  </Button>
);

/** What the finder never sees, and the button that places it: a row of its own under what it found. */
const flatRow = (studio: SteadyStudio, words: StudioCanvasWords) => (
  <span className="hg-objects-flat">
    <span>{words.objectsFlat}</span>
    {oldPanelsChip(studio, words)}
  </span>
);

/** A note that says why the act just pressed did nothing. */
const refused = (moves: SteadyStudio['objects']['moves']) => ({
  answers: true,
  onClose: moves.closeNote,
});

/**
 * The Objects step's one note at the foot (frames 1, 3, 5, 17, 18): what was found,
 * with Add all and Check one by one; the thing being checked, with Keep, Remove and Change kind; a
 * found stair room, with Go to Roof; nothing found, or no height data, said once; old
 * solar panels asked for beside each, as the finder never sees them; the design full.
 * A reader gets the words alone (`barMessagesOf`).
 */
export function objectsCandidate(
  studio: SteadyStudio,
  words: StudioCanvasWords,
  /** A size written in the person's units. */
  length: (metres: number) => string,
): ObjectsNoteCandidate | null {
  const { note, moves } = studio.objects;
  if (note === null) return feetCandidate(studio, words);
  switch (note.kind) {
    case 'found':
      return {
        tone: 'info',
        line: words.objectsFound(note.counts),
        act: { label: words.objectsAddAll, onPress: moves.addAll },
        chips: (
          <>
            <Button variant="secondary" size="sm" onClick={moves.checkOneByOne}>
              {words.objectsCheckOne}
            </Button>
            {note.flat ? flatRow(studio, words) : null}
          </>
        ),
        onClose: moves.closeNote,
      };
    case 'checking':
      return {
        tone: note.check ? 'warning' : 'info',
        line: words.objectsChecking(note.at, note.of, note.what, length(note.heightM), note.check),
        act: { label: words.objectsKeep, onPress: moves.keepFound },
        chips: (
          <>
            <Button variant="secondary" size="sm" onClick={moves.removeFound}>
              {words.objectsRemove}
            </Button>
            <Button variant="secondary" size="sm" onClick={moves.changeKind}>
              {words.objectsChangeKind}
            </Button>
          </>
        ),
        onClose: () => moves.pick(null),
      };
    case 'roof_part':
      return {
        tone: 'info',
        line: words.objectsRoofPart(note.what),
        act: { label: words.objectsToRoof, onPress: moves.toRoof },
        chips: (
          <Button variant="secondary" size="sm" onClick={moves.removeFound}>
            {words.objectsRemove}
          </Button>
        ),
      };
    case 'bump':
      return {
        tone: 'info',
        line: words.objectsBump(note.what, length(note.widthM), length(note.heightM)),
        act: { label: words.objectsAddOne, onPress: moves.keepFound },
        chips: (
          <Button variant="secondary" size="sm" onClick={moves.changeKind}>
            {words.objectsAnotherKind}
          </Button>
        ),
        onClose: () => moves.pick(null),
      };
    case 'nothing_found':
      return {
        tone: 'info',
        line: words.objectsNothing,
        ...(note.flat ? { chips: flatRow(studio, words), fades: false } : {}),
        onClose: moves.closeNote,
      };
    case 'no_height_data':
      return {
        tone: 'info',
        line: words.objectsNoData,
        // With no height data nothing at all is seen, so the flat things are not named apart.
        ...(note.flat ? { chips: oldPanelsChip(studio, words) } : {}),
        fades: false,
        onClose: moves.closeNote,
      };
    case 'locked':
      return { ...refused(moves), tone: 'info', line: words.objectLockedHeld };
    case 'no_copy':
      return { ...refused(moves), tone: 'info', line: words.objectsCopyNoRoom };
    case 'full':
      return { ...refused(moves), tone: 'warning', line: words.objectsFull };
    case 'placing':
      return null;
  }
}

/** What the scene draws of the Objects step: its things, and the marks round the one in hand. */
export interface ObjectsInScene {
  readonly shown: readonly ObjectShown[];
  /** The lengths to the two nearest sides of the thing in hand, each with its words. */
  readonly lengths: readonly ObjectLengthInScene[];
  /** A tap on a length opens its box; `null` for a reader and while a drag holds the thing. */
  readonly openLength: ((side: number) => void) | null;
  /** The walls and edges the thing in hand is pulled flush to, and the height they are drawn at. */
  readonly guides: readonly GuideSpan[];
  readonly guidesUpM: number;
  /** The page's layer over the roof's own lines, which the lengths are written into. */
  readonly layer: RefObject<HTMLDivElement | null>;
  /** The top view: every thing lies flat on the plan, a 2D shape as in Reslink, never a model. */
  readonly flat: boolean;
  /** The picked thing's turn knob shows: the top view, for a person who may change the design. */
  readonly turns: boolean;
  /** The Objects layer's tags, knob and bar on the page, which the scene places each frame. */
  readonly nodes: ObjectsOverlayNodes;
  /** The power lines in the top view, each through its poles. */
  readonly wires: readonly (readonly GroundPoint[])[];
}

/** A length as the scene draws it, its figure written out. */
export interface ObjectLengthInScene extends ObjectLengthShown {
  readonly text: string;
  /** Its spoken name as a control: the gap now, and that a tap changes it. */
  readonly label: TranslatedText;
}

export function useObjectsInScene(
  studio: Pick<StudioScreen, 'objects' | 'objectsDrawn' | 'units' | 'editing' | 'view'>,
  words: StudioCanvasWords,
  layer: ObjectsInScene['layer'],
): ObjectsInScene {
  const format = useFormat();
  const { picked, moves } = studio.objects;
  const { shown, lengths, guides, wires } = studio.objectsDrawn;
  const { units } = studio;
  // A reader's lengths are only read, and a reader turns nothing.
  const editable = studio.editing.kind === 'editor';
  // A locked thing's gaps are read, never typed: it stays put.
  const openLength = editable && picked?.locked !== true ? moves.openLength : null;
  // The top view lies flat (owner 2026-12-05): every thing, its marks and its lengths on the plan.
  const flat = studio.view === 'top';
  const [nodes] = useState(objectsOverlayNodes);
  const guidesUpM = flat
    ? 0
    : (lengths[0]?.upM ?? shown.find((thing) => thing.id === 'ghost')?.footM ?? 0);
  return useMemo(() => {
    const laid = flat ? shown.map((thing) => ({ ...thing, footM: 0 })) : shown;
    return {
      shown: laid,
      lengths: lengths.map((length) => {
        const text = format.roofLength(length.metres, units, false);
        const upM = flat ? 0 : length.upM;
        return { ...length, upM, text, label: words.objectGapEdit(text) };
      }),
      openLength,
      guides,
      guidesUpM,
      layer,
      flat,
      turns: flat && editable,
      nodes,
      wires,
    };
  }, [
    wires,
    shown,
    lengths,
    format,
    units,
    words,
    openLength,
    guides,
    guidesUpM,
    layer,
    flat,
    editable,
    nodes,
  ]);
}
