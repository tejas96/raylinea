'use client';
import type { PanelRowShown, SteelDrawn } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import { memo, useEffect, useMemo } from 'react';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, MeshBasicMaterial } from 'three';
import { sceneAt } from './scene-point';

/**
 * Where a picked purlin may hold its panels: a green band across each panel of its
 * row, where the panel's maker lets a clamp hold it, just over the glass. The Panels step's free-path
 * green: no other part of the steel is green. And the rows an engineer draws (plan edge 214): no steel
 * stands under them, so their panels are lit whole in the offer's blue, as the card lights its rows.
 */

/** Over the glass by this much, so the band never flickers into it. */
const OVER_M = 0.012;
/** Over the glass panels and under the picked part. */
const ZONE_ORDER = 7;
const OPACITY = 0.55;
const untouched = () => null;
/** Three numbers a point. */
const XYZ = 3;

type Point = readonly [number, number, number];

/** Two triangles a quad, each band's corners up its panel from the low edge `a` to `b`. */
function bandsOf(row: PanelRowShown, zones: readonly (readonly [number, number])[]): number[] {
  const out: number[] = [];
  const { alongM, upM } = row.size;
  for (const panel of row.model.panels) {
    const side = row.model.sides[panel.side];
    if (side === undefined) continue;
    const { along, up, normal } = side;
    const at = (x: number, y: number): Point =>
      sceneAt(
        panel.at.east + along.east * x + up.east * y + normal.east * OVER_M,
        panel.at.north + along.north * x + up.north * y + normal.north * OVER_M,
        panel.at.up + along.up * x + up.up * y + normal.up * OVER_M,
      );
    for (const [a, b] of zones) {
      const [y0, y1] = [Math.max(0, a) - upM / 2, Math.min(upM, b) - upM / 2];
      if (y1 <= y0) continue;
      const [p, q, r, u] = [
        at(-alongM / 2, y0),
        at(alongM / 2, y0),
        at(alongM / 2, y1),
        at(-alongM / 2, y1),
      ];
      // Two triangles a band.
      out.push(...p, ...q, ...r, ...p, ...r, ...u);
    }
  }
  return out;
}

/** Bands over panels, in one colour, as one mesh: `null` with none. */
function useBands(points: number[] | null, color: string) {
  const geometry = useMemo(() => {
    if (points === null || points.length === 0) return null;
    const shape = new BufferGeometry();
    shape.setAttribute('position', new Float32BufferAttribute(points, XYZ));
    return shape;
  }, [points]);
  const material = useMemo(
    () =>
      new MeshBasicMaterial({
        color,
        transparent: true,
        opacity: OPACITY,
        depthWrite: false,
        side: DoubleSide,
      }),
    [color],
  );
  useEffect(() => () => geometry?.dispose(), [geometry]);
  useEffect(() => () => material.dispose(), [material]);
  return { geometry, material };
}

/** The rows an engineer draws, each panel lit whole. */
export const StudioSteelByEngineer = memo(function StudioSteelByEngineer({
  ids,
  rows,
  palette,
}: {
  ids: SteelDrawn['byEngineer'];
  rows: readonly PanelRowShown[];
  palette: ThemePalette;
}) {
  const points = useMemo(() => {
    if (ids.length === 0) return null;
    const lit = new Set(ids);
    return rows.flatMap((row) => (lit.has(row.id) ? bandsOf(row, [[0, row.size.upM]]) : []));
  }, [ids, rows]);
  const { geometry, material } = useBands(points, palette['scene-panel-offer']);
  if (geometry === null) return null;
  return (
    <mesh
      name="steel-by-engineer"
      geometry={geometry}
      material={material}
      renderOrder={ZONE_ORDER}
      raycast={untouched}
    />
  );
});

export const StudioSteelZones = memo(function StudioSteelZones({
  zones,
  rows,
  palette,
}: {
  zones: SteelDrawn['zones'];
  rows: readonly PanelRowShown[];
  palette: ThemePalette;
}) {
  const row = zones === null ? undefined : rows.find((one) => one.id === zones.row);
  const points = useMemo(
    () => (zones === null || row === undefined ? null : bandsOf(row, zones.zones)),
    [zones, row],
  );
  const { geometry, material } = useBands(points, palette['scene-clear']);
  if (geometry === null) return null;
  return (
    <mesh
      name="steel-zones"
      geometry={geometry}
      material={material}
      renderOrder={ZONE_ORDER}
      raycast={untouched}
    />
  );
});
