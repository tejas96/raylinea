'use client';
import type { RoofFacts, RoofScene, StructureFoot, StudioDocument } from '@raylinea/domain';
import { useMemo } from 'react';
import type { SteelFallDrawn, SteelRodDrawn } from './steel-drawn';
import { steelFallOf } from './steel-fall-drawn';
import { steelRodsOf } from './steel-rods-drawn';

const NO_RODS: readonly SteelRodDrawn[] = [];
const NO_FALL: readonly SteelFallDrawn[] = [];

/**
 * What the Structure step draws on the roofs' floors besides the steel: the
 * lightning rods on their own feet with their earth strips, and the fall arrows; none outside the step.
 */
export function useSteelFloorDrawn(
  here: boolean,
  document: StudioDocument | null,
  scene: RoofScene,
  facts: RoofFacts,
  foot: StructureFoot | null,
) {
  const picked = foot?.kind === 'rod' ? foot.id : null;
  const rods = useMemo(
    () => (here ? steelRodsOf(document, scene, picked) : NO_RODS),
    [here, document, scene, picked],
  );
  const fall = useMemo(
    () => (here && document !== null ? steelFallOf({ document, scene, facts }) : NO_FALL),
    [here, document, scene, facts],
  );
  return { rods, fall };
}
