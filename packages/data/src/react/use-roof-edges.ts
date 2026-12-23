'use client';
import {
  type PanelMarketFacts,
  type RoofFacts,
  roofKindOf,
  type SafetyItem,
  type StudioDocument,
} from '@raylinea/domain';
import {
  openStretchesOn,
  type RoofStretch,
  roofsWorked,
  walledStretchesOn,
} from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import { itemNear, type PlaceOn, stretchNear } from './panels-safety-near';
import type { PointerScale } from './roof-step-view';

interface EdgesInput {
  readonly document: StudioDocument | null;
  readonly facts: RoofFacts;
  readonly panel: PanelMarketFacts;
  readonly latitude: number;
}

const NO_STRETCHES: readonly RoofStretch[] = [];

/** The edges of the design's roofs that are asked for: the open ones, or those with a wall. */
function stretchesOf(
  { document, facts, panel, latitude }: EdgesInput,
  read: typeof openStretchesOn,
): readonly RoofStretch[] {
  if (document === null) return NO_STRETCHES;
  const worked = roofsWorked(document, facts, latitude);
  return document.roofs.flatMap((roof, index) =>
    roofKindOf(roof) === 'hole' ? [] : read({ document, facts, panel, worked }, index),
  );
}

/** What a tap for a rail lands on: a rail that stands, an open edge, or an edge with a wall, which takes none. */
export interface RailTap {
  readonly rail: SafetyItem | null;
  readonly open: RoofStretch | null;
  readonly onWall: boolean;
}

/** The open edges of the roofs, worked out only while something speaks of them. */
export function useRoofEdges({ document, facts, panel, latitude }: EdgesInput, wanted: boolean) {
  const open = useMemo(
    () =>
      wanted ? stretchesOf({ document, facts, panel, latitude }, openStretchesOn) : NO_STRETCHES,
    [wanted, document, facts, panel, latitude],
  );
  const railAt = (spot: PlaceOn, scale: PointerScale | undefined): RailTap => {
    const rail = document === null ? null : itemNear(document, spot, scale, ['rail']);
    if (rail !== null) return { rail, open: null, onWall: false };
    const near = stretchNear(open, spot, scale);
    if (near !== null) return { rail, open: near, onWall: false };
    const walled = stretchesOf({ document, facts, panel, latitude }, walledStretchesOn);
    return { rail, open: null, onWall: stretchNear(walled, spot, scale) !== null };
  };
  return { open, railAt };
}
