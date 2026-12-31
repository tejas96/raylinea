'use client';
import type { SteelLegPull, SteelPartPull, SteelPlaced } from '@raylinea/data/react';
import type { ScreenProjector } from '@raylinea/domain';
import { useSyncExternalStore } from 'react';

/**
 * What a finger holds on the steel while it moves: a leg pulled and
 * how far, a purlin, a join or a rod dragged, or the place legs would go. It lives on the page alone, 60 times a second, and reaches the
 * design only once the finger lets go: the scene draws it, the foot says it, and nothing re-makes the
 * steel while it moves.
 */

/** A pull under way: the way chosen in its first 8 px (`null` before), how far, and what it reads. */
export interface LegPullHeld {
  readonly way: 'along' | 'slide' | null;
  readonly by: number;
  readonly facts: SteelLegPull;
}

/**
 * A purlin, a join or a rod on the move: the way chosen in its first 8 px (its place in `facts.ways`,
 * `null` before) and how far along it.
 */
export interface PartPullHeld {
  readonly way: number | null;
  readonly by: number;
  readonly facts: SteelPartPull;
}

export interface LegHeld {
  readonly pull: LegPullHeld | null;
  readonly ghost: SteelPlaced | null;
  readonly part: PartPullHeld | null;
}

const NOTHING: LegHeld = { pull: null, ghost: null, part: null };
let held = NOTHING;
const listeners = new Set<() => void>();
/** Where the scene's points fell on the screen in the frame last drawn: a press finds the leg by it. */
let projector: ScreenProjector | null = null;

/** The page holds one studio: its held leg is one too. */
export const legHeld = {
  now: (): LegHeld => held,
  set(next: Partial<LegHeld>) {
    const after = { ...held, ...next };
    if (after.pull === held.pull && after.ghost === held.ghost && after.part === held.part) return;
    held = after.pull === null && after.ghost === null && after.part === null ? NOTHING : after;
    for (const listener of listeners) listener();
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  /** The scene hands this each frame it draws. */
  seen(next: ScreenProjector) {
    projector = next;
  },
  projector: (): ScreenProjector | null => projector,
};

/**
 * A call, a notice or another app takes the page away mid-drag: `putBack` puts what was held back.
 * Returns what stops listening.
 */
export function onPageAway(putBack: () => void): () => void {
  const away = () => {
    if (document.visibilityState === 'hidden' || !document.hasFocus()) putBack();
  };
  window.addEventListener('blur', away);
  document.addEventListener('visibilitychange', away);
  return () => {
    window.removeEventListener('blur', away);
    document.removeEventListener('visibilitychange', away);
  };
}

export const useLegHeld = (): LegHeld =>
  useSyncExternalStore(legHeld.subscribe, legHeld.now, legHeld.now);
