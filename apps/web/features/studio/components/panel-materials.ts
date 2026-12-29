'use client';
import type { PanelRowShown } from '@raylinea/data/react';
import { STEEL_DRAW } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { useEffect, useLayoutEffect, useMemo } from 'react';
import {
  DoubleSide,
  type Material,
  MeshBasicMaterial,
  MeshStandardMaterial,
  RepeatWrapping,
  type Texture,
} from 'three';
import {
  backedGlassOf,
  castPastDepthOf,
  eachBoxOut,
  type PushedOut,
} from '../../../lib/scene/panel-glass';
import {
  glassTextureOf,
  type PanelGlass,
  panelBoxOf,
  panelFaceOf,
  plainBoxOf,
} from './panel-meshes';
import { SLAB_OUTWARD } from './panel-slabs';

/** What the panels are drawn with (plan §10): the glass of each look, the marks, and the one shape of each part. */

/** The mark on a panel that no longer fits lets its glass show through. */
const CUT_OPACITY = 0.62;

/** A gap up to this wide between two panels is closed in their shadow, in metres. */
const CLOSED_GAP_M = 0.06;
/** How far two panels' shadows run into each other, in metres, so no line of light stays between. */
const CAST_OVERLAP_M = 0.005;

/** A panel casts past its edges: each by itself, or a whole slab of them. */
const CAST_PAST: Readonly<Record<'each' | 'slab', PushedOut>> = {
  each: eachBoxOut,
  slab: {
    by: `transformed += ${SLAB_OUTWARD} * hgPastM;`,
    head: `attribute vec3 ${SLAB_OUTWARD};\n`,
  },
};

/**
 * The shadow pass of some rows of panels (`castPastDepthOf`): each casts half the rows' widest narrow gap past its
 * edges. A wide gap stays open: the map draws its light.
 */
export function usePanelDepth(
  rows: readonly PanelRowShown[],
  drawn: keyof typeof CAST_PAST,
): Material {
  const pastM = rows.reduce(
    (past, { gapM }) => (gapM > CLOSED_GAP_M ? past : Math.max(past, gapM / 2 + CAST_OVERLAP_M)),
    0,
  );
  const { material, setPast } = useMemo(() => castPastDepthOf(CAST_PAST[drawn]), [drawn]);
  useLayoutEffect(() => setPast(pastM), [setPast, pastM]);
  useEffect(() => () => material.dispose(), [material]);
  return material;
}

/** The glass of one look, and what stands round it, made once for the palette. */
export function usePanelMaterials(palette: ThemePalette) {
  const made = useMemo(() => {
    const texture = (glass: PanelGlass) => glassTextureOf(glass, palette);
    const placed = texture('real');
    const above = texture('flat');
    const offered = texture('offer');
    // The same pictures, each repeated along a slab.
    const slabs = [placed, above, offered].map((each) => {
      const repeated = each.clone();
      repeated.wrapS = RepeatWrapping;
      repeated.wrapT = RepeatWrapping;
      return repeated;
    });
    return {
      textures: [placed, above, offered, ...slabs],
      realSlab: backedGlassOf(slabs[0] as Texture, palette),
      // Past 10,000 panels the Structure step's glass is a slab's too, so the steel under it shows.
      glassSlab: new MeshStandardMaterial({
        map: slabs[0],
        transparent: true,
        opacity: STEEL_DRAW.panelGlass,
        depthWrite: false,
        roughness: 0.28,
        side: DoubleSide,
      }),
      flatSlab: new MeshBasicMaterial({ map: slabs[1], transparent: true, toneMapped: false }),
      offerSlab: new MeshBasicMaterial({
        map: slabs[2],
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: DoubleSide,
        forceSinglePass: true,
      }),
      // The box has no back (`panelBoxOf`): drawn from one side it was an empty frame from behind,
      // and cast the shadow of its thin sides alone, as a row of dots.
      real: [
        backedGlassOf(placed, palette),
        new MeshStandardMaterial({
          color: palette['scene-panel-frame'],
          roughness: 0.45,
          metalness: 0.25,
          side: DoubleSide,
        }),
      ],
      // In the Structure step the panels are glass, so the steel under them shows.
      glass: [
        new MeshStandardMaterial({
          map: placed,
          transparent: true,
          opacity: STEEL_DRAW.panelGlass,
          depthWrite: false,
          roughness: 0.28,
          side: DoubleSide,
        }),
        new MeshStandardMaterial({
          color: palette['scene-panel-frame'],
          transparent: true,
          opacity: STEEL_DRAW.panelGlass,
          depthWrite: false,
          side: DoubleSide,
        }),
      ],
      // Drawn with the things' fills, in order: an opaque one is always drawn before them.
      flat: new MeshBasicMaterial({ map: above, transparent: true, toneMapped: false }),
      offer: new MeshBasicMaterial({
        map: offered,
        transparent: true,
        depthWrite: false,
        toneMapped: false,
        side: DoubleSide,
        forceSinglePass: true,
      }),
      frame: new MeshStandardMaterial({
        color: palette['scene-panel-frame'],
        roughness: 0.6,
        metalness: 0.2,
      }),
      cut: new MeshBasicMaterial({
        color: palette['scene-bad'],
        transparent: true,
        opacity: CUT_OPACITY,
        depthWrite: false,
        toneMapped: false,
      }),
      shut: new MeshBasicMaterial({
        color: palette['scene-setback'],
        transparent: true,
        opacity: CUT_OPACITY,
        depthWrite: false,
        toneMapped: false,
      }),
      foot: new MeshStandardMaterial({ color: palette['scene-roof-concrete'], roughness: 0.95 }),
    };
  }, [palette]);
  useEffect(
    () => () => {
      const { textures, real, glass, ...others } = made;
      for (const each of [...textures, ...real, ...glass, ...Object.values(others)]) each.dispose();
    },
    [made],
  );
  return made;
}

/** The one shape of a panel, of its face alone, and of a leg. */
export function usePanelShapes() {
  const shapes = useMemo(
    () => ({ box: panelBoxOf(), face: panelFaceOf(), plain: plainBoxOf() }),
    [],
  );
  useEffect(
    () => () => {
      for (const shape of Object.values(shapes)) shape.dispose();
    },
    [shapes],
  );
  return shapes;
}
