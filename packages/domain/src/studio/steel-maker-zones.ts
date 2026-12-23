import type { EdgeStripRule } from '../format/steel-facts';
import type { StudioDocument } from './document';
import { cellPoint, filledCells, panelSizeOf, rowLayOf } from './panel-rows';
import { rowSurfaceOf } from './panel-stand';
import { type RoofFacts, roofFloorM } from './roof-levels';
import type { RoofScene } from './roof-scene';
import { panelsInZones, type RoofZones, ridgesOf, roofZonesOf } from './roof-zones';
import type { P2 } from './steel-maker-input';

/**
 * The edge strip of each roof of a design, where the wind pulls hardest, as the
 * weather view draws it: its width from the roof's true size and the market's code, and how many of
 * the design's panels stand in it. A roof whose market names no code has none.
 */
export interface RoofZonesShown {
  readonly roof: number;
  readonly zones: RoofZones | null;
  readonly panels: number;
}

/** Every roof's strip and the panels in it, in the order of the design's roofs. */
export function steelZonesOf(
  document: StudioDocument,
  scene: Pick<RoofScene, 'faces' | 'levels'>,
  facts: RoofFacts,
  rule: EdgeStripRule | null,
): RoofZonesShown[] {
  const rows = document.panels?.rows ?? [];
  const kinds = document.panels?.kinds ?? [];
  return document.roofs.map((roof, index) => {
    const ring = roof.corners.map((c): P2 => [c.east, c.north]);
    const ridges = ridgesOf(scene.faces.filter((face) => face.roof === index));
    const zones = roofZonesOf(ring, roofFloorM(document, index, facts), ridges, rule);
    const quads: P2[][] = [];
    for (const row of rows) {
      const spec = kinds.find((kind) => kind.id === row.kind)?.spec;
      const size = spec === undefined ? null : panelSizeOf(spec, row.way);
      if (row.on !== roof.id || size === null) continue;
      const lay = rowLayOf(row, size, rowSurfaceOf(scene, index, row.at).ground);
      const [a, u] = [size.alongM / 2, size.upM / 2];
      for (const cell of filledCells(row)) {
        quads.push(
          [
            [-a, -u],
            [a, -u],
            [a, u],
            [-a, u],
          ].map(([along, up]): P2 => {
            const way = cellPoint(lay, cell, along, up);
            return [row.at.east + way.east, row.at.north + way.north];
          }),
        );
      }
    }
    return { roof: index, zones, panels: panelsInZones(zones, quads) };
  });
}
