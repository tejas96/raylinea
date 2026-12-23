import {
  type EdgeStripRule,
  filledCells,
  type GroundPoint,
  type ModelPoint,
  type RoofFacts,
  type RoofScene,
  type StudioDocument,
} from '@raylinea/domain';
import {
  insideRings,
  ringAreaM2,
  rowSurfaceOf,
  steelZonesOf,
  upOn,
} from '@raylinea/domain/studio-kernel';
import type { SteelPartsDrawn } from './steel-drawn';
import type { EdgesShown, WeatherFlow } from './weather-view';

/**
 * The weather on the customer's own roofs: where the roofs with panels
 * stand, the edge strip of the market's code on each, the drains and the way the water runs to them,
 * and the longest bar of the steel. All of it worked out on the device from the roofs' true size: none
 * of it is a weather fact.
 */

/** What the scene draws lies this far over the roof, so the roof never shows through it, m. */
const OVER_M = 0.03;
/** A strip is drawn in pieces this long at most, so it lies on a sloped roof as the roof bends. */
const PIECE_M = 1;
const PIECES_MOST = 64;
/** The ring of the wind stands this far past the roofs' farthest corner, m. */
const RING_OUT_M = 2;
/** The water's arrows: about this many across a roof, each this share of the way between two. */
const FLOWS_ACROSS = 6;
const FLOW_LEAST_M = 1.5;
const FLOW_SHARE = 0.7;
/** No arrow starts this near a drain, m. */
const DRAIN_NEAR_M = 0.3;
const FLOWS_MOST = 120;
const TURN_DEG = 180;

/** The roofs that hold panels, by their place in the design; every roof where none holds any. */
export function roofsWithPanels(document: StudioDocument): number[] {
  const on = new Set((document.panels?.rows ?? []).map((row) => row.on));
  const held = document.roofs.flatMap((roof, index) => (on.has(roof.id) ? [index] : []));
  return held.length > 0 ? held : document.roofs.map((_, index) => index);
}

/** How many panels the design holds. */
export const panelsOf = (document: StudioDocument): number =>
  (document.panels?.rows ?? []).reduce((sum, row) => sum + filledCells(row).length, 0);

/** A place on a roof, at the roof's own surface there. */
function onRoof(scene: RoofScene, roof: number, at: GroundPoint, overM = OVER_M): ModelPoint {
  return { ...at, up: upOn(rowSurfaceOf(scene, roof, at).deck, at) + overM };
}

/** The middle of the roofs with panels, at the highest top, and how far round it the wind's ring stands. */
export function weatherMiddleOf(
  document: StudioDocument,
  scene: RoofScene,
  roofs: readonly number[],
): { readonly middle: ModelPoint; readonly reachM: number } {
  const corners = roofs.flatMap((index) => document.roofs[index]?.corners ?? []);
  if (corners.length === 0) return { middle: { east: 0, north: 0, up: 0 }, reachM: 0 };
  const easts = corners.map((c) => c.east);
  const norths = corners.map((c) => c.north);
  const [w, e, s, n] = [
    Math.min(...easts),
    Math.max(...easts),
    Math.min(...norths),
    Math.max(...norths),
  ];
  const up = Math.max(0, ...roofs.map((index) => scene.levels[index]?.topM ?? 0));
  return {
    middle: { east: (w + e) / 2, north: (s + n) / 2, up },
    reachM: Math.hypot(e - w, n - s) / 2 + RING_OUT_M,
  };
}

/** A strip `widthM` wide along a line, on the side `way` points to, in pieces that follow the roof. */
function stripAlong(
  scene: RoofScene,
  roof: number,
  [a, b]: readonly [GroundPoint, GroundPoint],
  way: GroundPoint,
): ModelPoint[][] {
  const long = Math.hypot(b.east - a.east, b.north - a.north);
  const pieces = Math.min(PIECES_MOST, Math.max(1, Math.ceil(long / PIECE_M)));
  const at = (t: number, out: number): GroundPoint => ({
    east: a.east + (b.east - a.east) * t + way.east * out,
    north: a.north + (b.north - a.north) * t + way.north * out,
  });
  return Array.from({ length: pieces }, (_, i) => {
    const [t0, t1] = [i / pieces, (i + 1) / pieces];
    return [at(t0, 0), at(t1, 0), at(t1, 1), at(t0, 1)].map((p) => onRoof(scene, roof, p));
  });
}

/** The left-hand square of a line, `width` long. */
function squareOf(a: GroundPoint, b: GroundPoint, width: number): GroundPoint {
  const long = Math.hypot(b.east - a.east, b.north - a.north) || 1;
  return { east: (-(b.north - a.north) / long) * width, north: ((b.east - a.east) / long) * width };
}

/** Twice a ring's area, signed: above 0, it runs anticlockwise seen from above. */
const turnOf = (ring: readonly GroundPoint[]): number =>
  ring.reduce((sum, a, i) => {
    const b = ring[(i + 1) % ring.length] as GroundPoint;
    return sum + a.east * b.north - b.east * a.north;
  }, 0);

/**
 * The edge strip of each roof with panels: its width, how many of the panels stand in it, and
 * the pieces the scene lays on the roofs; `null` where the market's code names no strip.
 */
export function weatherEdgesOf(
  document: StudioDocument,
  scene: RoofScene,
  facts: RoofFacts,
  rule: EdgeStripRule | null,
  roofs: readonly number[],
): { readonly shown: EdgesShown | null; readonly strips: ModelPoint[][] } {
  if (rule === null) return { shown: null, strips: [] };
  const zones = steelZonesOf(document, scene, facts, rule).filter(({ roof }) =>
    roofs.includes(roof),
  );
  const strips: ModelPoint[][] = [];
  const widths = new Set<number>();
  for (const { roof, zones: zone } of zones) {
    const ring = document.roofs[roof]?.corners ?? [];
    if (zone === null || ring.length < 3) continue;
    widths.add(zone.widthM);
    const inward = turnOf(ring) >= 0 ? 1 : -1;
    zone.lines.forEach(([p, q], i) => {
      const a = { east: p[0], north: p[1] };
      const b = { east: q[0], north: q[1] };
      const way = squareOf(a, b, zone.widthM);
      // The outline's edges come first, the ridges after them: a ridge's strip lies on both its sides.
      const sides = i < ring.length ? [inward] : [1, -1];
      for (const side of sides) {
        strips.push(
          ...stripAlong(scene, roof, [a, b], { east: way.east * side, north: way.north * side }),
        );
      }
    });
  }
  const inStrip = zones.reduce((sum, zone) => sum + zone.panels, 0);
  const shown = { widthsM: [...widths], inStrip, panels: panelsOf(document), source: rule.source };
  return { shown: widths.size === 0 ? null : shown, strips };
}

/** Where the water runs on a roof: to its nearest drain, or the way the person turned the fall. */
function flowsOn(
  scene: RoofScene,
  roof: number,
  ring: readonly GroundPoint[],
  drains: readonly GroundPoint[],
  fallDeg: number | null,
): WeatherFlow[] {
  const step = Math.max(FLOW_LEAST_M, Math.sqrt(ringAreaM2(ring)) / FLOWS_ACROSS);
  const easts = ring.map((c) => c.east);
  const norths = ring.map((c) => c.north);
  const out: WeatherFlow[] = [];
  for (let east = Math.min(...easts) + step / 2; east < Math.max(...easts); east += step) {
    for (let north = Math.min(...norths) + step / 2; north < Math.max(...norths); north += step) {
      const from = { east, north };
      if (!insideRings(from, [ring])) continue;
      const to = flowEnd(from, drains, fallDeg, step);
      if (to === null || !insideRings(to, [ring])) continue;
      out.push([onRoof(scene, roof, from), onRoof(scene, roof, to)]);
    }
  }
  return out;
}

function flowEnd(
  from: GroundPoint,
  drains: readonly GroundPoint[],
  fallDeg: number | null,
  step: number,
): GroundPoint | null {
  if (drains.length > 0) {
    const near = drains.reduce((best, drain) =>
      Math.hypot(drain.east - from.east, drain.north - from.north) <
      Math.hypot(best.east - from.east, best.north - from.north)
        ? drain
        : best,
    );
    const far = Math.hypot(near.east - from.east, near.north - from.north);
    if (far < DRAIN_NEAR_M) return null;
    const go = Math.min(far * FLOW_SHARE, step * FLOW_SHARE);
    return {
      east: from.east + ((near.east - from.east) / far) * go,
      north: from.north + ((near.north - from.north) / far) * go,
    };
  }
  if (fallDeg === null) return null;
  const turn = (fallDeg * Math.PI) / TURN_DEG;
  const go = step * FLOW_SHARE;
  return { east: from.east + Math.sin(turn) * go, north: from.north + Math.cos(turn) * go };
}

/**
 * Rain on the roofs with panels: their area, the drains a person marked on their floors, and
 * the way the water runs. A floor with no drain and no fall turned shows no arrows: the app never
 * guesses which way a roof falls.
 */
export function weatherRainOf(
  document: StudioDocument,
  scene: RoofScene,
  roofs: readonly number[],
): {
  readonly areaM2: number;
  readonly drains: ModelPoint[];
  readonly flows: WeatherFlow[];
} {
  const floors = document.steel?.floors ?? [];
  const drains: ModelPoint[] = [];
  const flows: WeatherFlow[] = [];
  let areaM2 = 0;
  for (const index of roofs) {
    const roof = document.roofs[index];
    if (roof === undefined) continue;
    areaM2 += ringAreaM2(roof.corners);
    const own = floors.filter((floor) => floor.on === roof.id);
    const marked = own.flatMap((floor) => floor.drains ?? []);
    drains.push(...marked.map((drain) => onRoof(scene, index, drain)));
    const fall = own.find((floor) => typeof floor.fallTo === 'object')?.fallTo;
    const fallDeg = typeof fall === 'object' ? fall.deg : null;
    flows.push(...flowsOn(scene, index, roof.corners, marked, fallDeg));
  }
  return { areaM2, drains, flows: flows.slice(0, FLOWS_MOST) };
}

/** The longest bar of the steel, end to end; `null` with no steel made. */
export function longestBarOf(
  made: SteelPartsDrawn | null,
): { readonly from: ModelPoint; readonly to: ModelPoint; readonly lengthM: number } | null {
  if (made === null) return null;
  const { bars } = made;
  let best = -1;
  let bestM = 0;
  for (let i = 0; i < bars.count; i += 1) {
    const k = i * 3;
    const long = Math.hypot(
      (bars.to[k] ?? 0) - (bars.from[k] ?? 0),
      (bars.to[k + 1] ?? 0) - (bars.from[k + 1] ?? 0),
      (bars.to[k + 2] ?? 0) - (bars.from[k + 2] ?? 0),
    );
    if (long > bestM) [best, bestM] = [i, long];
  }
  if (best === -1) return null;
  const point = (list: SteelPartsDrawn['bars']['from'], i: number): ModelPoint => ({
    east: list[i * 3] ?? 0,
    north: list[i * 3 + 1] ?? 0,
    up: list[i * 3 + 2] ?? 0,
  });
  return { from: point(bars.from, best), to: point(bars.to, best), lengthM: bestM };
}
