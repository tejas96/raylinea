'use client';
import {
  BOM_OPTIONS,
  type BomAct,
  type BomHand,
  type BomOption,
  type BomOwn,
  type CountedStep,
  type ShownBom,
} from '@raylinea/domain';
import {
  BUYING_ACTS,
  bomActed,
  bomAdded,
  bomDrawn,
  bomPaired,
  bomWith,
  withBomHand,
} from '@raylinea/domain/studio-kernel';
import { useMemo, useState } from 'react';
import { aKey } from '../client/creation-key';
import { lineIn, mostPanelsOf } from './bom-lines-of';
import type { PaperChoice } from './bom-papers-view';
import type { BomHeld, BomMoves } from './bom-screen-view';
import { ownSizeOf } from './steel-own-size';
import {
  type BomChangesInput,
  groupAddedTo,
  type Held,
  isFull,
  type LineAt,
  lineAtOf,
  mustClose,
  openedAt,
  paperPicked,
  redrawnOf,
  useCard,
  useUndone,
} from './use-bom-card';

/** What a person does to the BOM while its window stands open, each act one step of Undo. */

const NO_HAND: BomHand = {};
const NONE_DONE: ReadonlySet<CountedStep> = new Set();
/** Each opening starts without a rate: one goes on a paper only where a person asks for it. */
const FIRST_PAPER: PaperChoice = { reader: 'office', size: 'a4', withRates: false };

export function useBomChanges(input: BomChangesInput): {
  readonly held: BomHeld;
  readonly moves: BomMoves;
  /** The card that stands open, by its opening: also while its line is counted again. `null`: none does. */
  readonly opening: string | null;
  /** The card of a line opens on its rate; `walks`: from one line with none to the next. */
  readonly openRate: (key: string, walks?: boolean) => void;
  /** The list with every change made up to now, also one no render has seen; `null` before the count. */
  readonly listNow: () => ShownBom | null;
  readonly openIt: () => void;
  readonly closeIt: () => void;
  /** *Back*: the card closes first; `false` with none open. */
  readonly back: () => boolean;
} {
  const { open, bom, coming, history, latest, editable, commit, sections, wired } = input;
  const opens = editable || input.looks;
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
  const openLine = (line: string, as?: Pick<LineAt, 'rate'>) => {
    if (!opens) return;
    // The line that stands open already is pressed again: its card did not close.
    const at = card?.line.key === line ? lineAtOf(held) : null;
    show(
      { ...openedAt(line, as), ...(at && { opening: at.opening, together: at.together }) },
      { full: null },
    );
  };
  const card = useCard(input, held, shown, counting);
  if (mustClose(now, input, open && shown !== null && card === null)) {
    set({ at: null, drew: null });
  }
  const adding = groupAddedTo(held);
  const printing = paperPicked(held);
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
    if (!editable || counting || list === null || at === null) return false;
    const next = make(at.present.bom ?? NO_HAND, list);
    const kept = next !== null && commit((present) => withBomHand(present, next));
    const full = kept ? null : at.present;
    setNow((was) => {
      if (was === null) return null;
      // The card stays on the line it shows: after an Undo of the drawings that is the line of before.
      const at = was.at && 'line' in was.at && card ? { ...was.at, line: card.line.key } : was.at;
      return { ...was, full, drew: null, at, ...(kept ? after : {}) };
    });
    return kept;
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
    const at = opens ? openedAt(id) : null;
    return change((own) => bomAdded(own, { ...item, id }), { at });
  };
  return {
    held: {
      ...{ bom: shown, may: editable, opens, card, adding, printing, undone, counting },
      onlyByHand: held?.only === true && byHand > 0,
      redrawn: undone !== null || coming ? null : redrawnOf(drew, counted),
      full: held !== null && isFull(held, history),
    },
    openIt: () =>
      setNow({
        ...{ at: null, only: false, drew: null, full: null },
        waited: latest.current?.future[0],
        heard: undefined,
      }),
    closeIt: () => setNow(null),
    opening: lineAtOf(held)?.opening ?? null,
    openRate: (key, walks) => openLine(key, { rate: walks ? 'walk' : 'one' }),
    listNow: shownNow,
    back: () => {
      if (card === null && adding === null && printing === null) return false;
      show(null);
      return true;
    },
    moves: {
      openLine: (key) => {
        openLine(key);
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
        const at = lineAtOf(held);
        if (at === null || line === undefined || twin == null || counting) return;
        set({ at: { ...at, line: line.key, together: on } });
        if (on) change((own, list) => bomPaired(own, list, line.key, twin.line.key));
      },
      draw: () => {
        const list = shownNow();
        const design = latest.current;
        const at = lineAtOf(held);
        const line = card && list && lineIn(list, card.line.key);
        if (!editable || counting || !line || !list || design === null || at === null) return;
        const drawn = bomDrawn(design.present, list, line, wired);
        if (drawn === null || !commit(() => drawn.document)) return;
        const together = card.twin?.together ?? null;
        set({ at: { ...at, line: drawn.key, together }, drew: { before: list, key: line.key } });
      },
      startAdd: (group) => {
        if (editable) show({ group }, { full: null });
      },
      startPrint: () => show({ paper: FIRST_PAPER }, { full: null }),
      choosePaper: (to) => {
        if (printing !== null) set({ at: { paper: { ...printing, ...to } } });
      },
      add: (item) => addItem(item, false),
      addTo: (key, more, typed, told) =>
        change(
          (own, list) => {
            const line = lineIn(list, key);
            if (line === null) return own;
            const to = line.order + more;
            const acts: readonly BomAct[] = [
              { do: 'order', to },
              { do: 'words', to: typed },
              // What the customer reads already stays so.
              ...(told ? [{ do: 'told', to: true } as const] : []),
            ];
            return acts.reduce<ReturnType<typeof bomActed>>((next, act) => {
              if (next === null || bom === null) return null;
              return bomActed(
                next,
                next === own ? list : bomWith(bom, next, done),
                [key],
                act,
                aKey,
              );
            }, own);
          },
          { at: openedAt(key) },
        ),
      addOption: (option: BomOption) => {
        const { group, unit } = BOM_OPTIONS[option];
        const panel = option === 'spare_panel' ? mostPanelsOf(bom)?.name : undefined;
        addItem({ option, group, unit, order: 1, ...(panel && { named: panel }) }, true);
      },
      showByHand: (only) => set({ only }),
    },
  };
}
