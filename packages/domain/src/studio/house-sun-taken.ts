import type { ShadeSource } from './house-sun-facts';
import { shadeNamerOf } from './house-sun-source';
import type { OfferWork } from './panel-offers-work';
import { cellPlace, cellPoint, type Way } from './panel-rows';
import { type RowStanding, type RowSun, rowsNearOf, towardOf } from './panel-sun';
import { addedTo } from './panel-sun-rows';
import type { PanelDesign } from './panel-work';
import { crownAlong, type Eye, hitAlong, skylineAtBearing } from './site-skyline';
import type { SunBlockers } from './site-sun-blockers';
import type { SunSample } from './site-sunlight';
import { dotOf } from './view-pin';

/** How much of the year's sun each thing round the panels takes, by its name. */

const RADIANS = Math.PI / 180;
/** So many panels say what shades a site: a wide one is read here and there. */
const PANELS_READ = 400;

/** What stands before one sample of the sun: where, and the share it takes; `null` where nothing does. */
function standsBefore(blockers: SunBlockers, eye: Eye, sun: SunSample) {
  const bearing = sun.azimuthDeg * RADIANS;
  const way = { east: Math.sin(bearing), north: Math.cos(bearing) };
  const slope = Math.tan(sun.elevationDeg * RADIANS);
  const solid = hitAlong(blockers, eye, way, slope);
  if (solid !== null) return { at: solid, takes: 1 };
  if (blockers.far !== null && sun.elevationDeg < skylineAtBearing(blockers.far, sun.azimuthDeg))
    return { at: null, takes: 1 };
  const crown = blockers.see == null ? null : crownAlong(blockers.see, eye, way, slope);
  return crown === null ? null : { at: crown.at, takes: 1 - crown.pass };
}

type Taken = Map<ShadeSource, number>;
const take = (taken: Taken, from: ShadeSource | null, share: number) => {
  if (from !== null) taken.set(from, (taken.get(from) ?? 0) + share);
};

/** Each source's part of the shade on the panels, to compare one with another. */
export function shadeTakenOf(
  design: PanelDesign,
  { input: { blockers }, samples }: OfferWork,
  rows: readonly RowStanding[],
  suns: readonly RowSun[],
): ReadonlyMap<ShadeSource, number> {
  const taken: Taken = new Map();
  const count = suns.reduce((sum, { panels }) => sum + panels.length, 0);
  const every = Math.max(1, Math.ceil(count / PANELS_READ));
  const direct = 1 - (blockers?.sky.share ?? 0);
  const nameOf = blockers === null ? null : shadeNamerOf(design, blockers.drawn);
  const nearOf = rowsNearOf(rows);
  const toward = samples.map(towardOf);
  let at = 0;
  const readPanel = (middle: Way, { lay }: RowStanding, panel: RowSun['panels'][number]) => {
    for (const loss of panel.lossBy.values()) take(taken, 'panels', loss);
    if (blockers === null || nameOf === null) return;
    const normal = lay.sides[cellPlace(lay, panel.cell).side]?.normal;
    if (normal === undefined) return;
    const { east, north, up } = addedTo(middle, cellPoint(lay, panel.cell));
    const square = toward.map((way) => Math.max(0, dotOf(way, normal)));
    const all = square.reduce((sum, each) => sum + each, 0);
    samples.forEach((sun, i) => {
      const weight = square[i] ?? 0;
      if (weight === 0) return;
      const met = standsBefore(blockers, { east, north, height: up }, sun);
      if (met === null) return;
      const from = met.at === null ? 'hills' : nameOf(met.at, up);
      take(taken, from, (direct * weight * met.takes) / all);
    });
  };
  rows.forEach((standing, r) => {
    const { middle } = nearOf(r);
    for (const panel of suns[r]?.panels ?? []) {
      if (at % every === 0) readPanel(middle, standing, panel);
      at += 1;
    }
  });
  return taken;
}
