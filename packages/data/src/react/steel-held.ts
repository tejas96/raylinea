'use client';
import {
  type History,
  handsCarried,
  historyEveryState,
  type StudioDocument,
  steelFramedNew,
  steelLostAnswered,
  steelMarkedHere,
  type WalksCovered,
  type WiringRules,
  walkCutAtGlass,
  walkMovedOffGlass,
} from '@raylinea/domain';
import { useCallback, useMemo, useRef, useState } from 'react';
import {
  askOf,
  questionOf,
  type SteelChangeSaid,
  type SteelHeldAsk,
  type SteelHeldQuestion,
  type SteelWorkGiven,
  withoutGiven,
} from './steel-held-ask';
import { pathChanged } from './steel-walks-changes';

/**
 * Every step's change on its way to the screen and the save: a panel row it added takes
 * the design's steel at once, and a change that would take steel a person changed by hand, or lay a
 * panel over a walkway, is held for one question, asked in the step where it was made; so is one a
 * step asks of itself, as a leg taken out that leaves a bay past the rule (`M17`). Held, it is
 * shown and not saved — nor is a system write saved over it: one rides on the held change and is
 * saved with the answer. The answer saves it, one Undo step for both; × is an Undo of the change,
 * keeping a quiet write made meanwhile. An Undo puts the question away as × does, and a Redo onto
 * that change, never saved, asks it again, a quiet write since or not. Every step's change passes
 * here, so the Roof and Objects steps ask too. Steel a hand changed is asked of first, then strings made
 * by hand that it breaks; a walkway the answer still leaves under glass asks last.
 */

/** A change held for its question. */
export interface SteelHeld {
  readonly ask: SteelHeldQuestion;
  /** The history before the change: × puts it back. */
  readonly before: History<StudioDocument>;
  /** The change as made, with what rides on it: what an answer saves. */
  readonly shown: History<StudioDocument>;
  /** A quiet write went into `before` while the question waited: × saves it. */
  readonly wrote?: true;
  /** What the change's own yes gave up: no question after this one asks of it. */
  readonly given?: SteelWorkGiven;
}

/**
 * What becomes of a change: on its way, handed back unsaved by an Undo past a question, held, or
 * refused while one waits.
 */
export type SteelGuarded =
  | { readonly kind: 'go'; readonly history: History<StudioDocument> }
  /** Shown and not saved: an Undo past a waiting question hands back the design as it was saved. */
  | { readonly kind: 'back'; readonly history: History<StudioDocument> }
  | { readonly kind: 'held'; readonly held: SteelHeld }
  | { readonly kind: 'wait' };

export interface SteelGuard {
  /** `said`: what the step says of its own change; its question, where the change asks nothing else. */
  readonly check: (
    before: History<StudioDocument> | null,
    next: History<StudioDocument>,
    said?: SteelChangeSaid,
  ) => SteelGuarded;
  readonly hold: (held: SteelHeld) => void;
  /**
   * A system write while a question waits (a scan's height, a note seen): it rides on the held change,
   * shown, and saved only with the answer; `true` where one waits, so the caller saves nothing.
   */
  readonly ride: (next: History<StudioDocument>) => boolean;
}

/** An Undo or a Redo: a step along the history, never a new change. */
const undone = (before: History<StudioDocument>, next: History<StudioDocument>) =>
  next.present === before.past.at(-1) || next.present === before.future[0];

/**
 * What becomes of `next`, made on `before`, while `held` waits for its answer or not. `unasked` is the
 * last held change put away with no answer: it was never saved. `said`: what the step says of its change.
 */
export function steelGuarded(
  held: SteelHeld | null,
  before: History<StudioDocument> | null,
  next: History<StudioDocument>,
  unasked: SteelHeld | null,
  rules: WiringRules,
  said?: SteelChangeSaid,
): SteelGuarded {
  if (before === null) return { kind: 'go', history: next };
  if (undone(before, next)) {
    // An Undo goes first, even while a question waits: it puts the question away as × does. The
    // change it held stays next for a Redo, never saved; the design it hands back is the one saved,
    // so, as ×, it saves nothing — but a quiet write made while the question waited.
    if (held !== null) {
      const saved = next.present === held.before.present && held.wrote !== true;
      return { kind: saved ? 'back' : 'go', history: next };
    }
    // A Redo onto a change put away unasked asks its question again, and saves nothing.
    if (unasked !== null && next.present === unasked.shown.present) {
      const { wrote: _saved, ...asked } = unasked;
      return { kind: 'held', held: { ...asked, before, shown: next } };
    }
    return { kind: 'go', history: next };
  }
  return held !== null ? { kind: 'wait' } : changeGuarded(before, next, rules, said);
}

/** What becomes of a change with no question waiting: kept, or held for its own. */
function changeGuarded(
  before: History<StudioDocument>,
  next: History<StudioDocument>,
  rules: WiringRules,
  said: SteelChangeSaid | undefined,
): SteelGuarded {
  const given = said?.kind === 'given' ? said : null;
  const was = withoutGiven(before.present, given);
  // What a hand changed goes with its row where the row left its table.
  const carried = handsCarried(was, steelFramedNew(was, next.present));
  // A row this page changed is marked so, so the step's note never says an older app took its steel.
  const framed = steelMarkedHere(before.present, carried);
  const shown = framed === next.present ? next : { ...next, present: framed };
  const own = said?.kind === 'bay' ? said : null;
  const ask = questionOf(was, shown.present, rules) ?? own;
  return ask === null
    ? { kind: 'go', history: shown }
    : { kind: 'held', held: { ask, before, shown, ...(given === null ? {} : { given }) } };
}

/**
 * Where a quiet write into every state of a history (*Not now* on a walkway offer, a note's new sums)
 * took each state of it: the state at its place in the history the write left; one it does not hold
 * stays as it was.
 */
function movedBy(
  from: History<StudioDocument>,
  to: History<StudioDocument>,
): (state: StudioDocument) => StudioDocument {
  const was = [...from.past, from.present, ...from.future];
  const now = [...to.past, to.present, ...to.future];
  return (state) => {
    const at = was.length === now.length ? was.indexOf(state) : -1;
    return at < 0 ? state : (now[at] ?? state);
  };
}

/** A held change as a quiet write into every state left it: the same where it left it as it was. */
function heldMoved(held: SteelHeld, move: (state: StudioDocument) => StudioDocument): SteelHeld {
  const before = historyEveryState(held.before, move);
  const shown = historyEveryState(held.shown, move);
  if (before === held.before && shown === held.shown) return held;
  return { ...held, before, shown, ...(before === held.before ? {} : { wrote: true as const }) };
}

/**
 * The design with the walkways under the new glass answered: each moved off it, or its stretch under
 * the glass taken out; a walkway's lifeline is laid again along what is left, in the same change.
 * `null` where one could not be: the panel would stay on it.
 */
function walksAnswered(
  document: StudioDocument,
  covered: WalksCovered,
  move: boolean,
): StudioDocument | null {
  return covered.walks.reduce<StudioDocument | null>(
    (now, { id }) =>
      now === null
        ? null
        : pathChanged(now, id, (at) => (move ? walkMovedOffGlass(at, id) : walkCutAtGlass(at, id))),
    document,
  );
}

/**
 * A question answered: the design as the answer leaves the change; `null` where it could not be. The
 * step's own question has one answer that keeps the change: *Leave it so*.
 */
function answeredOf(held: SteelHeld, yes: boolean): StudioDocument | null {
  const { ask, shown } = held;
  if (ask.kind === 'lost') return steelLostAnswered(shown.present, ask.lost, yes);
  if (ask.kind === 'strings' && ask.legs !== null)
    return steelLostAnswered(shown.present, ask.legs, false);
  return ask.kind === 'walk' ? walksAnswered(shown.present, ask.covered, yes) : shown.present;
}

/**
 * The guard every change passes, and the question it holds. A question stands while the change it
 * asks of is what the screen shows: an Undo, or "Open theirs", puts it away.
 */
export function useSteelHeld(
  latest: { readonly current: History<StudioDocument> | null },
  setHistory: (next: History<StudioDocument>) => void,
  queue: { readonly put: (document: StudioDocument) => void },
  /** What the strings on the panels are cut by. */
  rules: WiringRules,
): { readonly guard: SteelGuard; readonly ask: SteelHeldAsk | null } {
  const [held, setHeld] = useState<SteelHeld | null>(null);
  // What a change reads at the moment it runs, never a render behind.
  const now = useRef<SteelHeld | null>(null);
  // The last held change put away with no answer: never saved, so a Redo onto it asks again.
  const unasked = useRef<SteelHeld | null>(null);
  const put = useCallback((next: SteelHeld | null) => {
    if (next === null && now.current !== null) unasked.current = now.current;
    now.current = next;
    setHeld(next);
  }, []);
  /** The question waiting now; one whose change the screen no longer shows is put away. */
  const waiting = useCallback(() => {
    const asked = now.current;
    if (asked !== null && latest.current !== asked.shown) put(null);
    return now.current;
  }, [latest, put]);
  const guard = useMemo(
    (): SteelGuard => ({
      check: (before, next, said) => {
        const asked = waiting();
        const guarded = steelGuarded(asked, before, next, unasked.current, rules, said);
        // Past a waiting question only an Undo goes: the question goes with it.
        if (asked !== null && guarded.kind !== 'held' && guarded.kind !== 'wait') put(null);
        return guarded;
      },
      hold: put,
      ride: (next) => {
        const asked = waiting();
        // The write went into every state: the change put away unasked, and the design × goes back
        // to, follow it, so a Redo onto that change still asks, and × keeps the write.
        const at = latest.current;
        const move = at === null ? null : movedBy(at, next);
        if (move !== null && unasked.current !== null)
          unasked.current = heldMoved(unasked.current, move);
        if (asked === null) return false;
        put({ ...(move === null ? asked : heldMoved(asked, move)), shown: next });
        return true;
      },
    }),
    [waiting, put, latest, rules],
  );
  const answer = useCallback(
    (yes: boolean) => {
      const asked = waiting();
      if (asked === null) return;
      const present = answeredOf(asked, yes);
      // A walkway the answer could not change keeps its question open, and it says so.
      if (present === null) {
        if (asked.ask.kind === 'walk') put({ ...asked, ask: { ...asked.ask, failed: true } });
        return;
      }
      put(null);
      unasked.current = null;
      const next = present === asked.shown.present ? asked.shown : { ...asked.shown, present };
      setHistory(next);
      // One answered, what else the change breaks asks next: strings made by hand, then a covered walkway.
      const { kind } = asked.ask;
      const was = withoutGiven(asked.before.present, asked.given ?? null);
      const after = kind === 'bay' ? null : questionOf(was, present, rules, kind);
      if (after !== null) put({ ...asked, ask: after, shown: next });
      else queue.put(next.present);
    },
    [waiting, put, setHistory, queue, rules],
  );
  const back = useCallback(() => {
    const asked = waiting();
    put(null);
    if (asked === null) return;
    // × is the change undone: Redo asks its question again (`unasked`), Undo goes on before it.
    const future = [asked.shown.present, ...asked.shown.future];
    setHistory({ ...asked.before, future, made: asked.shown.made, undone: true });
    // The design as it was saved, but for a quiet write made while the question waited: saved now.
    if (asked.wrote === true) queue.put(asked.before.present);
  }, [waiting, put, setHistory, queue]);
  const shown = held !== null && latest.current === held.shown ? held : null;
  const ask = useMemo(
    () => (shown === null ? null : askOf(shown, answer, back)),
    [shown, answer, back],
  );
  return { guard, ask };
}
