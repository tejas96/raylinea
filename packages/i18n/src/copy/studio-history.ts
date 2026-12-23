import type { TranslatedText } from '@raylinea/contracts';
import type { StudioChange, StudioStep } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { STEP_NAME } from './studio-step-names';

type T = Translator['t'];

/** What the studio's Undo and Redo say: the change they took back or made again (`T-M05-002`). */
const HISTORY = {
  undone: /*i18n*/ { id: 'Undone. Redo puts it back.' },
  redone: /*i18n*/ { id: 'Redone. Undo takes it back.' },
  undoneWhat: /*i18n*/ { id: 'Undone: {what}. Redo puts it back.' },
  redoneWhat: /*i18n*/ { id: 'Redone: {what}. Undo takes it back.' },
  undoWaits: /*i18n*/ { id: 'That change was made in {step}. Undo it there.' },
  redoWaits: /*i18n*/ { id: 'That change was made in {step}. Redo it there.' },
  undoneIn: /*i18n*/ { id: 'Undone: a change made in {step}. Redo puts it back.' },
  redoneIn: /*i18n*/ { id: 'Redone: a change made in {step}. Undo takes it back.' },
  changeRoofAdded: /*i18n*/ { id: 'the new roof' },
  changeRoofDeleted: /*i18n*/ { id: 'the deleted roof' },
  changePicture: /*i18n*/ { id: 'the picture change' },
  changeSize: /*i18n*/ { id: 'the picture size' },
  changeHeight: /*i18n*/ { id: 'the height change' },
  changeShape: /*i18n*/ { id: 'the shape change' },
};

/** What one change did, as Undo and Redo name it; a change nobody sees is not named. */
const CHANGE_WORD: Record<Exclude<StudioChange, 'other'>, (t: T) => TranslatedText> = {
  roof_added: (t) => t(HISTORY.changeRoofAdded),
  roof_deleted: (t) => t(HISTORY.changeRoofDeleted),
  picture: (t) => t(HISTORY.changePicture),
  size: (t) => t(HISTORY.changeSize),
  height: (t) => t(HISTORY.changeHeight),
  shape: (t) => t(HISTORY.changeShape),
};

/**
 * The bar's line after Undo (`undone`) or Redo, naming what it changed; `step`: the step that made the change,
 * where it is not the one in hand.
 */
export function historyLine(
  t: T,
  undone: boolean,
  { change, step }: { readonly change: StudioChange; readonly step: StudioStep | null },
): TranslatedText {
  if (change === 'other') {
    if (step === null) return t(undone ? HISTORY.undone : HISTORY.redone);
    return t(undone ? HISTORY.undoneIn : HISTORY.redoneIn, { step: t(STEP_NAME[step]) });
  }
  const what = CHANGE_WORD[change](t);
  return t(undone ? HISTORY.undoneWhat : HISTORY.redoneWhat, { what });
}

/**
 * The bar's line when Undo (`undone`) or Redo would change what a later step made, which this step
 * does not show: nothing changed, and where to go to do it.
 */
export function historyWaitsLine(t: T, undone: boolean, step: StudioStep): TranslatedText {
  return t(undone ? HISTORY.undoWaits : HISTORY.redoWaits, { step: t(STEP_NAME[step]) });
}
