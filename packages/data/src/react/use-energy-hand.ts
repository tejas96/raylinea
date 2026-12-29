'use client';
import {
  type EnergyHand,
  type EnergySet,
  type History,
  type StudioDocument,
  withLossSet,
} from '@raylinea/domain';
import { useMemo, useRef, useState } from 'react';
import type { LossMoves } from './energy-view';
import { panelsCommitOf } from './panels-commit';
import { useStableMoves } from './stable-moves';

interface Slid {
  readonly name: EnergySet;
  readonly percent: number;
  /** How the loss stood before the slide. */
  readonly was: number;
}

/** The design with what a person says of its losses; with nothing said it has no such part. */
function withEnergy(now: StudioDocument, energy: EnergyHand | undefined): StudioDocument {
  const { energy: _was, ...rest } = now;
  return energy === undefined ? rest : { ...rest, energy };
}

/**
 * What a person says of the losses of a year, with the slide under their finger: every number that reads the
 * year moves with it. The design keeps it once, on release.
 */
export function useEnergyHand(
  input: Parameters<typeof panelsCommitOf>[0] & {
    readonly history: History<StudioDocument> | null;
  },
): { readonly hand: EnergyHand | undefined; readonly moves: LossMoves } {
  const own = input.history?.present.energy;
  const [slid, setSlid] = useState<Slid | null>(null);
  /** The slide as it is now: a press of − or + slides and keeps in one go, before any redraw. */
  const now = useRef<Slid | null>(null);
  const hold = (next: Slid | null) => {
    now.current = next;
    setSlid(next);
  };
  const commit = panelsCommitOf(input, 'energy');
  const set = (name: EnergySet, percent: number | null) => {
    commit((design) => withEnergy(design, withLossSet(design.energy, name, percent)));
  };
  const moves = useStableMoves<LossMoves>({
    slide: (name, percent, was) => {
      const { current } = now;
      hold({ name, percent, was: current?.name === name ? current.was : was });
    },
    keep: () => {
      const kept = now.current;
      hold(null);
      if (kept !== null && kept.percent !== kept.was) set(kept.name, kept.percent);
    },
    letGo: () => hold(null),
    set,
    reset: (name) => set(name, null),
  });
  const hand = useMemo(
    () => (slid === null ? own : withLossSet(own, slid.name, slid.percent)),
    [own, slid],
  );
  return { hand, moves };
}
