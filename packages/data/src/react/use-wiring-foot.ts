'use client';
import {
  emptyFilled,
  type StudioWiring,
  type WiringFoot,
  type WiringStepState,
} from '@raylinea/domain';
import type { WiringOn } from '@raylinea/domain/studio-kernel';
import { useMemo, useState } from 'react';
import type { PanelGround } from './use-panel-design';
import { useWiringAsk } from './use-wiring-ask';
import type { WiringFacts } from './use-wiring-facts';
import { useWiringJoined } from './use-wiring-joined';
import type { WiringWorks } from './use-wiring-works';
import type { WiringLegs } from './wiring-legs';
import { type PartsFrom, wiringPartOf } from './wiring-parts';
import type { WiringFootShown } from './wiring-screen-view';
import { shareAskOf } from './wiring-share-ask';

/** The parts that list the catalog: for the whole roof, or for one inverter. */
const LISTS_MODELS: ReadonlySet<WiringFoot['kind']> = new Set([
  ...(['models', 'free', 'remove', 'shut_off'] as const),
]);

/** What the parts at the foot ask of the maths while they stand. */
function useFootAsks(input: {
  readonly foot: WiringFoot | null;
  readonly wiring: StudioWiring | null;
  /** What a share over the inverters reads. */
  readonly on: WiringOn | null;
  readonly ground: PanelGround | null;
  readonly models: WiringFacts['models'];
  readonly tries: number;
}) {
  const { foot, wiring, on, ground, models, tries } = input;
  const kind = foot?.kind;
  const one = foot?.kind === 'models' ? foot.one : null;
  const removed = foot?.kind === 'remove' ? foot.box : null;
  const lists = foot !== null && LISTS_MODELS.has(foot.kind);
  const choicesAsk = useMemo(() => {
    if (!lists || on === null || models === null) return null;
    const at = wiring?.boxes.findIndex(({ id }) => id === one) ?? -1;
    return { ...on, wiring, models, one: at < 0 ? null : at };
  }, [lists, on, wiring, models, one]);
  const shareAsk = useMemo(() => {
    if (on === null || wiring === null) return null;
    const count = wiring.boxes.length;
    // The sizes a press of + may take: the most this roof feeds is of the smallest of them.
    if (kind === 'boxes') return shareAskOf(on, wiring, { to: 'count', count }, [], models ?? []);
    if (removed !== null) return shareAskOf(on, wiring, { to: 'without', box: removed }, [], []);
    // Two that fit in place of one: each string may then come to an input of its own.
    if (kind === 'shade') {
      return shareAskOf(on, wiring, { to: 'count', count: count + 1 }, [], models ?? []);
    }
    return kind === 'free'
      ? shareAskOf(on, wiring, { to: 'count', count: count + 1, same: true }, [], [])
      : null;
  }, [on, wiring, kind, removed, models]);
  const choices = useWiringAsk('choices', ground, choicesAsk, tries);
  const share = useWiringAsk('count', ground, shareAsk, tries);
  const { answer: counted, coming: working, failed } = share;
  return { choices, shared: { counted, working, failed } };
}

/** The part of the step at the foot, as the page shows it; `null` where its thing is gone. */
export function useWiringFoot(
  input: Omit<
    PartsFrom,
    'works' | 'choices' | 'choicesFailed' | 'shared' | 'joined' | 'empty' | 'before' | 'under'
  > & {
    readonly foot: WiringFoot | null;
    readonly works: WiringWorks | null;
    /** The inverters to pick from: off the grid only those that run a house with a battery. */
    readonly models: WiringFacts['models'];
    readonly ground: PanelGround | null;
    readonly legs: WiringLegs | null;
    readonly state: WiringStepState;
  },
): WiringFootShown | null {
  const { foot, works, facts, models, ground, legs, state, ...rest } = input;
  const wiring = rest.stands ? (works?.wiring ?? null) : null;
  const { choices, shared } = useFootAsks({
    ...{ foot, wiring, on: facts.shareOn, ground, models, tries: state.tries },
  });
  const joined = useWiringJoined({
    ...{ works: foot?.kind === 'free' ? works : null, on: facts.on, legs, ground },
    tries: state.tries,
  });
  // Looked for once: on a big site that takes a while.
  const empty = useMemo(() => {
    if (foot?.kind !== 'free' || works === null || facts.on === null) return null;
    const { document, wiring: now, read } = works;
    const filled = emptyFilled(document, now, read.free, facts.on.rules);
    return filled && { nth: filled.nth, panels: filled.panels };
  }, [foot?.kind, works, facts.on]);
  // The wiring as the string's card or *Move* opened.
  const compares = wiring !== null && (foot?.kind === 'string' || foot?.kind === 'move');
  const [opened, setOpened] = useState<{
    readonly foot: WiringFoot;
    readonly wiring: StudioWiring;
  } | null>(null);
  if ((compares ? foot : null) !== (opened?.foot ?? null)) {
    setOpened(compares ? { foot, wiring } : null);
  }
  if (foot === null) return null;
  return wiringPartOf(foot, {
    ...{ ...rest, works, facts, shared, joined, empty, before: opened?.wiring ?? null },
    choices: choices.answer,
    choicesFailed: choices.failed || facts.modelsAgain !== null,
    under: state.feet.at(-2)?.kind ?? null,
  });
}
