'use client';
import type { StringId, StudioWiring, WiringFoot, WiringStepState } from '@raylinea/domain';
import type { WiringOn } from '@raylinea/domain/studio-kernel';
import { useMemo, useState } from 'react';
import type { PanelGround } from './use-panel-design';
import { useWiringAsk } from './use-wiring-ask';
import type { WiringFacts } from './use-wiring-facts';
import type { WiringWorks } from './use-wiring-works';
import { type PartsFrom, wiringPartOf } from './wiring-parts';
import type { WiringFootShown } from './wiring-screen-view';
import { shareAskOf } from './wiring-share-ask';

/** The parts that list the catalog: for the whole roof, or for one inverter. */
const listsModels = (foot: WiringFoot | null): boolean =>
  foot?.kind === 'models' || foot?.kind === 'free' || foot?.kind === 'remove';

/** What the parts at the foot ask of the maths while they stand. */
function useFootAsks(input: {
  readonly foot: WiringFoot | null;
  readonly wiring: StudioWiring | null;
  readonly on: WiringOn | null;
  readonly ground: PanelGround | null;
  readonly models: WiringFacts['models'];
  readonly tries: number;
}) {
  const { foot, wiring, on, ground, models, tries } = input;
  const kind = foot?.kind;
  const one = foot?.kind === 'models' ? foot.one : null;
  const removed = foot?.kind === 'remove' ? foot.box : null;
  const lists = listsModels(foot);
  const choicesAsk = useMemo(() => {
    if (!lists || on === null || models === null) return null;
    const at = wiring?.boxes.findIndex(({ id }) => id === one) ?? -1;
    return { ...on, wiring, models, one: at < 0 ? null : at };
  }, [lists, on, wiring, models, one]);
  const shareAsk = useMemo(() => {
    if (on === null || wiring === null) return null;
    if (kind === 'boxes') return shareAskOf(on, wiring, { to: 'share' }, [], []);
    if (removed !== null) return shareAskOf(on, wiring, { to: 'without', box: removed }, [], []);
    return kind === 'free'
      ? shareAskOf(on, wiring, { to: 'count', count: wiring.boxes.length + 1 }, [], [])
      : null;
  }, [on, wiring, kind, removed]);
  const choices = useWiringAsk('choices', ground, choicesAsk, tries);
  const share = useWiringAsk('count', ground, shareAsk, tries);
  return { choices, shared: { counted: share.answer, working: share.coming } };
}

/** The part of the step at the foot, as the page shows it; `null` where its thing is gone. */
export function useWiringFoot(
  input: Omit<PartsFrom, 'works' | 'choices' | 'choicesFailed' | 'shared' | 'before' | 'under'> & {
    readonly foot: WiringFoot | null;
    readonly works: WiringWorks | null;
    readonly ground: PanelGround | null;
    readonly state: WiringStepState;
  },
): WiringFootShown | null {
  const { foot, works, facts, ground, state, ...rest } = input;
  const wiring = rest.stands ? (works?.wiring ?? null) : null;
  const { choices, shared } = useFootAsks({
    ...{ foot, wiring, on: facts.on, ground, models: facts.models, tries: state.tries },
  });
  // The wiring as the string's card opened.
  const string = foot?.kind === 'string' ? foot.string : null;
  const [opened, setOpened] = useState<{
    readonly string: StringId;
    readonly wiring: StudioWiring;
  } | null>(null);
  if (string !== (opened?.string ?? null)) {
    setOpened(string === null || wiring === null ? null : { string, wiring });
  }
  if (foot === null) return null;
  return wiringPartOf(foot, {
    ...{ ...rest, works, facts, shared, before: opened?.wiring ?? null },
    ...{ choices: choices.answer, choicesFailed: choices.failed },
    under: state.feet.at(-2)?.kind ?? null,
  });
}
