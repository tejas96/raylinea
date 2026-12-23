'use client';
import { type RoofName, roofNameOf } from '@raylinea/domain';
import { useMemo } from 'react';
import { type PanelOffered, panelKindFrom, panelSized } from './panel-kind-of';
import { roofAsksOf, roofsToLay } from './panels-asks';
import type { PanelsTotal } from './panels-screen-view';
import type { PanelsInput } from './panels-step-input';
import { type LayoutRead, type LayoutWanted, layoutWanted } from './use-panel-layouts';

/** A roof with no panel and no word on it, and how its own card would lay it. */
interface BareRoof {
  readonly roof: string;
  readonly name: RoofName;
  readonly wanted: LayoutWanted;
}

const NO_ROOFS: readonly BareRoof[] = [];

/**
 * The roofs drawn after the panels were placed, which take panels and have none, with no word on them;
 * none while the design has no panel at all.
 */
export function useBareRoofs(
  { document, roofFacts, here, editable }: PanelsInput,
  own: PanelOffered | null,
): readonly BareRoof[] {
  const asked = here && editable;
  return useMemo(() => {
    const { rows = [], setups = [] } = document?.panels ?? {};
    if (!asked || document === null || rows.length === 0) return NO_ROOFS;
    if (own === null || !panelSized(own)) return NO_ROOFS;
    const kind = panelKindFrom(own, own.key);
    const spoken = new Set([...rows, ...setups].map(({ on }) => on));
    const asks = roofAsksOf(document, {});
    return roofsToLay(document, asks, roofFacts).flatMap(({ roof, hold }): BareRoof[] => {
      const name = roofNameOf(document, document.roofs.indexOf(roof));
      if (hold === null || name === null || spoken.has(roof.id)) return [];
      const wanted = layoutWanted(
        kind,
        asks.filter(({ on }) => on === roof.id),
      );
      return [{ roof: roof.id, name, wanted }];
    });
  }, [document, roofFacts, own, asked]);
}

/** The first of them a layout puts panels on: the pill never offers a roof where none fits. */
export const emptyRoofOf = (
  bare: readonly BareRoof[],
  layoutOf: (wanted: LayoutWanted) => LayoutRead,
): PanelsTotal['empty'] =>
  bare.find(({ wanted }) => {
    const layout = layoutOf(wanted);
    return typeof layout !== 'string' && layout.order.length > 0;
  }) ?? null;
