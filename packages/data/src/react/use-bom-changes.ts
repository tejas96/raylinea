'use client';
import {
  BOM_OPTIONS,
  type Bom,
  type BomAct,
  type BomGroupName,
  type BomHand,
  type BomLine,
  type BomOption,
  type BomOwn,
  type CountedStep,
  changeStepOf,
  type History,
  type ShownBom,
  type StudioDocument,
} from '@raylinea/domain';
import {
  type BomAsk,
  BUYING_ACTS,
  bomActed,
  bomAdded,
  bomDrawn,
  bomPaired,
  bomWith,
  twinOf,
  withBomHand,
} from '@raylinea/domain/studio-kernel';
import { useMemo, useState } from 'react';
import { aKey } from '../client/creation-key';
import { changedFrom, lineIn, linesApart, type SectionOffers, sizesOf } from './bom-lines-of';
import type { BomCard, BomHeld, BomMoves, BomUndone } from './bom-screen-view';
import type { PanelsCommit } from './panels-commit';
import { ownSizeOf } from './steel-own-size';

/** What a person does to the BOM while its window stands open, each act one step of Undo. */

const NO_HAND: BomHand = {};
const NONE_DONE: ReadonlySet<CountedStep> = new Set();

type LineAt = { readonly line: string; readonly together: boolean | null };

/** What stands open in the window. It ends with the window: the next one opens on the whole list. */
interface Held {
  readonly at: LineAt | { readonly group: BomGroupName } | null;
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

interface Input {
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
  readonly commit: PanelsCommit;
  readonly sections: SectionOffers;
}

const lineAtOf = (held: Held | null): LineAt | null =>
  held?.at != null && 'line' in held.at ? held.at : null;

/**
 * What stands open closes, and stays closed: another person took the turn, or its line is gone. The turn that
 * comes back, or an Undo that brings the line back, opens nothing by itself.
 */
const mustClose = (held: Held | null, editable: boolean, gone: boolean): boolean =>
  held?.at != null && (!editable || (gone && 'line' in held.at));

/** The card of the open line; `null` where it is gone, as after an Undo of the item itself. */
function useCard(
  { history, wired, sections }: Input,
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
    const pair = twinOf(shown, line);
    const other = pair === null ? null : lineIn(shown, pair.key);
    return {
      line,
      // Two that are not the same any more, as after an Undo, are not one pair.
      twin: other && pair && { line: other, together: at.together !== false && pair.same },
      sizes: sizesOf(line, wired, sections),
      canDraw: !counting && bomDrawn(document, shown, line, wired) !== null,
    };
  }, [shown, document, at, drew, counting, wired, sections]);
}

/** What the last Undo in this window took back. */
function useUndone(input: Input, held: Held | null): BomUndone | null {
  const { bom, done, history } = input;
  const waited = held?.waited;
  const heard = held?.heard;
  return useMemo(() => {
    const was = history?.future[0];
    if (held === null || bom === null || history === null) return null;
    if (was === undefined || was === waited) return null;
    const step = changeStepOf(history.present, was);
    if (step === null) return null;
    // Drawings that changed back change many lines: the step says it, not one of them.
    const lines =
      step === 'result' ? linesApart((hand) => bomWith(bom, hand, done), was, history.present) : [];
    return { step, lines, heard: was === heard };
  }, [held, waited, heard, bom, done, history]);
}

export function useBomChanges(input: Input): {
  readonly held: BomHeld;
  readonly moves: BomMoves;
  readonly openIt: () => void;
  readonly closeIt: () => void;
  /** *Back*: the card closes first; `false` with none open. */
  readonly back: () => boolean;
} {
  const { open, bom, coming, history, latest, editable, commit, sections, wired } = input;
  const [now, setNow] = useState<Held | null>(null);
  const held = open ? now : null;
  const set = (change: Partial<Held>) => setNow((was) => was && { ...was, ...change });
  /** Another card, or the list again: what the last Undo said is said. */
  const show = (at: Held['at'], change?: Partial<Held>) =>
    set({ at, heard: latest.current?.future[0], ...(counting ? {} : { drew: null }), ...change });
  // While a change is counted, a line the old count has not may only be on its way: nothing is asked of it.
  const done = coming ? NONE_DONE : input.done;
  const hand = history?.present.bom ?? NO_HAND;
  const counted = useMemo(() => bom && bomWith(bom, hand, done), [bom, hand, done]);
  const drew = held?.drew ?? null;
  /** The count of the new drawings is on its way: the lines of before still stand, and none of them is changed. */
  const counting = coming && drew !== null;
  const shown = counting ? drew.before : counted;
  const card = useCard(input, held, shown, counting);
  if (mustClose(now, editable, open && shown !== null && card === null)) {
    set({ at: null, drew: null });
  }
  const adding = held?.at && 'group' in held.at ? held.at.group : null;
  const undone = useUndone(input, held);
  const byHand = shown?.byHand ?? 0;

  /** The list as the newest design has it: a field left by a tap saves before the tap is read. */
  const shownNow = (): ShownBom | null => {
    const at = latest.current;
    return bom === null || at === null ? null : bomWith(bom, at.present.bom ?? NO_HAND, done);
  };
  /** One change of the BOM; `null` from `make`, or a save that takes no more: the design is full of them. */
  const change = (
    make: (hand: BomHand, shown: ShownBom) => BomHand | null,
    after?: Partial<Pick<Held, 'at'>>,
  ) => {
    const list = shownNow();
    const at = latest.current;
    if (!editable || counting || list === null || at === null) return;
    const next = make(at.present.bom ?? NO_HAND, list);
    const kept = next !== null && commit((present) => withBomHand(present, next));
    const full = kept ? null : at.present;
    setNow((was) => {
      if (was === null) return null;
      // The card stays on the line it shows: after an Undo of the drawings that is the line of before.
      const at = was.at && 'line' in was.at && card ? { ...was.at, line: card.line.key } : was.at;
      return { ...was, full, drew: null, at, ...(kept ? after : {}) };
    });
  };
  const act: BomMoves['act'] = (what, key, twin) => {
    const keys = twin !== undefined && BUYING_ACTS.has(what.do) ? [key, twin] : [key];
    change((own, list) => bomActed(own, list, keys, what, aKey));
  };
  /** An act on the line of the open card, and on the other of its pair. */
  const actHere = (what: BomAct) => {
    if (card === null) return;
    act(what, card.line.key, card.twin?.together ? card.twin.line.key : undefined);
  };
  /** `opens`: its card stands open next; else the list. */
  const addItem = (item: Omit<BomOwn, 'id'>, opens: boolean) => {
    const id = aKey();
    const at = opens ? { line: id, together: null } : null;
    change((own) => bomAdded(own, { ...item, id }), { at });
  };
  /** The panel of the design with the most of it: a spare is one of those. */
  const mostPanels = (): BomLine | undefined =>
    bom?.groups
      .find(({ group }) => group === 'panels')
      ?.lines.reduce((most, line) => (line.qty > most.qty ? line : most));

  return {
    held: {
      ...{ bom: shown, may: editable, card, adding, undone, counting },
      onlyByHand: held?.only === true && byHand > 0,
      redrawn:
        drew === null || undone !== null || coming || counted === null
          ? null
          : changedFrom(drew.before, counted),
      full: held !== null && held.full !== null && held.full === history?.present,
    },
    openIt: () =>
      setNow({
        ...{ at: null, only: false, drew: null, full: null },
        waited: latest.current?.future[0],
        heard: undefined,
      }),
    closeIt: () => setNow(null),
    back: () => {
      if (card === null && adding === null) return false;
      show(null);
      return true;
    },
    moves: {
      openLine: (key) => {
        if (editable) show({ line: key, together: null }, { full: null });
      },
      closeCard: () => show(null),
      doneCard: () => {
        if (card?.line.labels.some(({ kind }) => kind === 'moved')) actHere({ do: 'accept' });
        show(null);
      },
      act,
      ownSection: (typed) => {
        const size = ownSizeOf(typed, sections.like[typed.shape]);
        if (size !== null) actHere({ do: 'size', to: { section: size } });
        return size !== null;
      },
      together: (on) => {
        const { line, twin } = card ?? {};
        if (line === undefined || twin == null || counting) return;
        set({ at: { line: line.key, together: on } });
        if (on) change((own, list) => bomPaired(own, list, line.key, twin.line.key));
      },
      draw: () => {
        const list = shownNow();
        const at = latest.current;
        const line = card && list && lineIn(list, card.line.key);
        if (!editable || counting || !line || !list || at === null) return;
        const drawn = bomDrawn(at.present, list, line, wired);
        if (drawn === null || !commit(() => drawn.document)) return;
        const together = card.twin?.together ?? null;
        set({ at: { line: drawn.key, together }, drew: { before: list, key: line.key } });
      },
      startAdd: (group) => {
        if (editable) show({ group }, { full: null });
      },
      add: (item) => addItem(item, false),
      addTo: (key, more, typed) =>
        change(
          (own, list) => {
            const line = lineIn(list, key);
            if (line === null) return own;
            const to = line.order + more;
            const next = bomActed(own, list, [key], { do: 'order', to }, aKey);
            if (next === null || bom === null) return null;
            return bomActed(
              next,
              bomWith(bom, next, done),
              [key],
              { do: 'words', to: typed },
              aKey,
            );
          },
          { at: { line: key, together: null } },
        ),
      addOption: (option: BomOption) => {
        const { group, unit } = BOM_OPTIONS[option];
        const panel = option === 'spare_panel' ? mostPanels()?.name : undefined;
        addItem({ option, group, unit, order: 1, ...(panel && { named: panel }) }, true);
      },
      showByHand: (only) => set({ only }),
    },
  };
}
