'use client';
import {
  type Bom,
  type BomGroupName,
  type CountedStep,
  type History,
  type ShownBom,
  type ShownLine,
  type StudioDocument,
  walkStepOf,
} from '@raylinea/domain';
import { type BomAsk, bomDrawn, bomWith, twinOf } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import { aKey } from '../client/creation-key';
import { changedFrom, lineIn, linesApart, type SectionOffers, sizesOf } from './bom-lines-of';
import type { PaperChoice } from './bom-papers-view';
import type { BomCard, BomUndone } from './bom-screen-view';
import type { PanelsCommit } from './panels-commit';

/** What stands open in the BOM's window: a line's card, an item to add, the BOM on paper, and what the last Undo took back. */

/** `rate`: opened for its rate; `walk`: from one line with none to the next. */
export type LineAt = {
  readonly line: string;
  readonly together: boolean | null;
  readonly rate?: 'one' | 'walk';
  /** This opening of a card. It stays as the line changes its key, as with new drawings. */
  readonly opening: string;
};

/** A card that opens. */
export const openedAt = (line: string, as?: Pick<LineAt, 'rate'>): LineAt => ({
  ...{ line, together: null, opening: aKey() },
  ...as,
});

/** What stands open in the window. It ends with the window: the next one opens on the whole list. */
export interface Held {
  readonly at: LineAt | { readonly group: BomGroupName } | { readonly paper: PaperChoice } | null;
  readonly only: boolean;
  /** The list as it was when the drawings changed, and the line it was changed on. */
  readonly drew: { readonly before: ShownBom; readonly key: string } | null;
  /** The design as it was when it took no more changes: any change of it, or an Undo, makes room. */
  readonly full: StudioDocument | null;
  /** What Redo already held as the window opened: that Undo was not made here. */
  readonly waited: StudioDocument | undefined;
  /** What Redo held as a card opened or closed: that Undo is said already. */
  readonly heard: StudioDocument | undefined;
}

export interface BomChangesInput {
  readonly open: boolean;
  /** The count of the design; `null` while a step before works. */
  readonly bom: Bom | null;
  /** A change since is still counted. */
  readonly coming: boolean;
  /** The steps done far enough that a changed line the count no longer has is gone. */
  readonly done: ReadonlySet<CountedStep>;
  readonly wired: BomAsk['wired'];
  readonly history: History<StudioDocument> | null;
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly editable: boolean;
  /** The person sees what a line costs: its card opens also where they change nothing of the design. */
  readonly looks: boolean;
  /** The two cables of the open card cost another amount each: what is done to one is not done to the other by itself. */
  readonly apart: boolean;
  readonly commit: PanelsCommit;
  readonly sections: SectionOffers;
}

/** The line whose card stands open. */
export const lineAtOf = (held: Held | null): LineAt | null =>
  held?.at != null && 'line' in held.at ? held.at : null;

/**
 * What stands open closes, and stays closed: its line is gone, or another person took the turn (the card of a
 * person who sees what it costs stays). The turn that comes back, or an Undo that brings the line back, opens
 * nothing by itself. A paper changes nothing: whoever sees the list has it.
 */
export const mustClose = (
  held: Held | null,
  { editable, looks }: BomChangesInput,
  gone: boolean,
): boolean => {
  if (held?.at == null || 'paper' in held.at) return false;
  return 'line' in held.at ? gone || !(editable || looks) : !editable;
};

/** The other cable of a line, and whether the two are done as one. */
function twinIn(
  shown: ShownBom,
  line: ShownLine,
  asked: boolean | null,
  { editable, apart }: Pick<BomChangesInput, 'editable' | 'apart'>,
): BomCard['twin'] {
  const pair = twinOf(shown, line);
  const other = pair === null ? null : lineIn(shown, pair.key);
  if (pair === null || other === null) return null;
  if (asked === null) return { line: other, together: pair.same && !apart };
  // Two that are not the same any more, as after an Undo, are not one pair; for a person who changes no count of
  // the design it is about the rates alone.
  return { line: other, together: asked && (pair.same || !editable) };
}

/** The card of the open line; `null` where it is gone, as after an Undo of the item itself. */
export function useCard(
  { history, wired, sections, editable, apart }: BomChangesInput,
  held: Held | null,
  shown: ShownBom | null,
  counting: boolean,
): BomCard | null {
  const at = lineAtOf(held);
  const drew = held?.drew ?? null;
  const document = history?.present ?? null;
  return useMemo(() => {
    if (shown === null || document === null || at === null) return null;
    // An Undo of the drawings gives the line its key of before again.
    const line = (counting ? null : lineIn(shown, at.line)) ?? (drew && lineIn(shown, drew.key));
    if (line === null) return null;
    return {
      line,
      twin: twinIn(shown, line, at.together, { editable, apart }),
      sizes: sizesOf(line, wired, sections),
      canDraw: !counting && bomDrawn(document, shown, line, wired) !== null,
      rate: at.rate ?? null,
    };
  }, [shown, document, at, drew, counting, wired, sections, editable, apart]);
}

/** What the last Undo in this window took back. */
export function useUndone(input: BomChangesInput, held: Held | null): BomUndone | null {
  const { bom, done, history } = input;
  const waited = held?.waited;
  const heard = held?.heard;
  return useMemo(() => {
    const was = history?.future[0];
    if (held === null || bom === null || history === null) return null;
    if (was === undefined || was === waited) return null;
    const step = walkStepOf(history, false);
    if (step === null) return null;
    // Drawings that changed back change many lines: the step says it, not one of them.
    const lines =
      step === 'result' ? linesApart((hand) => bomWith(bom, hand, done), was, history.present) : [];
    return { step, lines, heard: was === heard };
  }, [held, waited, heard, bom, done, history]);
}

/** What the new drawings changed in the list. */
export const redrawnOf = (drew: Held['drew'], counted: ShownBom | null) =>
  drew === null || counted === null ? null : changedFrom(drew.before, counted);

/** The last act did not fit, and nothing changed since. */
export const isFull = ({ full }: Held, history: BomChangesInput['history']): boolean =>
  full !== null && full === history?.present;

/** What the paper is asked for. */
export const paperPicked = (held: Held | null): PaperChoice | null =>
  held?.at && 'paper' in held.at ? held.at.paper : null;

/** The group that an item is added to. */
export const groupAddedTo = (held: Held | null): BomGroupName | null =>
  held?.at && 'group' in held.at ? held.at.group : null;
