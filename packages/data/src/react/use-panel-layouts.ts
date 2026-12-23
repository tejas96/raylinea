'use client';
import type { PanelKind, PanelLayout } from '@raylinea/domain';
import type { PanelDesign, RoofAsk } from '@raylinea/domain/studio-kernel';
import { useContext, useEffect, useInsertionEffect, useRef, useState } from 'react';
import { SiteReaderContext } from './site-readers';
import type { PanelGround } from './use-panel-design';

/**
 * The layouts a screen asks for, worked out one at a time off the page's thread, the
 * most wanted first, and kept while the design stays: a panel looked at again, or a layout picked
 * again, answers at once. A panel's layout depends on its size alone, so two of one size share one.
 */

/** A layout wanted: a panel's size, and how each roof is asked to be laid. */
export interface LayoutWanted {
  /** Names the whole of the ask (`layoutKeyOf`). */
  readonly key: string;
  readonly kind: PanelKind;
  readonly roofs: readonly RoofAsk[];
}

/** A layout as far as it is known: on its way, could not be worked out, or there. */
export type LayoutRead = PanelLayout | 'coming' | 'failed';

/** Two asks of one key have one answer. */
export const layoutWanted = (kind: PanelKind, roofs: readonly RoofAsk[]): LayoutWanted => ({
  key: JSON.stringify([kind.spec.lengthMm, kind.spec.widthMm, roofs]),
  kind,
  roofs,
});

export interface PanelLayouts {
  of(wanted: LayoutWanted): LayoutRead;
  /** Moves on with each answer: what is worked out from the layouts is worked out again then. */
  readonly version: number;
  /** Asks again for the layouts that could not be worked out. */
  retry(): void;
}

type Known = Map<string, PanelLayout | 'failed'>;

export function usePanelLayouts(
  ground: PanelGround | null,
  wanted: readonly LayoutWanted[],
): PanelLayouts {
  const { panels: reader } = useContext(SiteReaderContext);
  // By the design it was worked out for: an older design's layouts go with it.
  const [kept] = useState(() => new WeakMap<PanelDesign, Known>());
  const [version, setTold] = useState(0);
  const tell = () => setTold((times) => times + 1);
  const newest = useRef({ ground, wanted });
  useInsertionEffect(() => {
    newest.current = { ground, wanted };
  });
  const working = useRef(false);
  const knownOf = (design: PanelDesign): Known => {
    const known = kept.get(design) ?? new Map();
    kept.set(design, known);
    return known;
  };
  const work = async () => {
    if (working.current) return;
    working.current = true;
    // Read again at each turn: what a person wants now goes before what they wanted a moment ago.
    for (;;) {
      const { ground: on, wanted: asks } = newest.current;
      if (on === null) break;
      const known = knownOf(on.design);
      const next = asks.find((ask) => !known.has(ask.key));
      if (next === undefined) break;
      wish += 1;
      const layout = await reader.layout({ ...on, wish, kind: next.kind, roofs: next.roofs });
      known.set(next.key, layout ?? 'failed');
      tell();
    }
    working.current = false;
  };
  const keys = wanted.map((ask) => ask.key).join('\n');
  // biome-ignore lint/correctness/useExhaustiveDependencies: a new design or a new want starts the work, which reads the newest of both
  useEffect(() => void work(), [ground, keys]);
  return {
    version,
    of: (ask) => (ground === null ? 'coming' : (knownOf(ground.design).get(ask.key) ?? 'coming')),
    retry: () => {
      if (ground === null) return;
      const known = knownOf(ground.design);
      for (const [key, layout] of known) if (layout === 'failed') known.delete(key);
      tell();
      void work();
    },
  };
}

/** Each ask is a wish of its own: they go one by one, so none waits behind another. */
let wish = 0;
