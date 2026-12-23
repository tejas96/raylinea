'use client';
import { type KeptRow, layoutBeside, type PanelLayout } from '@raylinea/domain';
import { useMemo } from 'react';
import type { LayoutRead, LayoutWanted } from './use-panel-layouts';

/** The card's layouts with the rows that stay before their own: each made once. */
export function useBesideKept(
  layoutOf: (wanted: LayoutWanted) => LayoutRead,
  kept: readonly KeptRow[],
): (wanted: LayoutWanted) => LayoutRead {
  // biome-ignore lint/correctness/useExhaustiveDependencies: other rows that stay are other layouts
  const made = useMemo(() => new WeakMap<PanelLayout, PanelLayout>(), [kept]);
  return (wanted) => {
    const layout = layoutOf(wanted);
    if (typeof layout === 'string' || kept.length === 0) return layout;
    const known = made.get(layout) ?? layoutBeside(layout, kept);
    made.set(layout, known);
    return known;
  };
}
