import { MONTHS_PER_YEAR } from '../format/month';
import type { GroundPoint } from './ground';
import { type PlaneShare, planeOfNormal } from './panel-energy';
import { NearIndex } from './panel-quads';
import {
  cellPlace,
  cellPoint,
  filledCells,
  type RowGround,
  type RowLay,
  rowCorners,
  type Way,
} from './panel-rows';
import {
  addedTo,
  type Caster,
  GLASS_PLACES,
  glassPlaces,
  highestHidden,
  placesShaded,
  sidesNear,
} from './panel-sun-rows';
import type { PanelRow } from './panels';
import { type Plane, upOn } from './roof-cuts';
import type { Eye } from './site-skyline';
import { sunPassOf } from './site-skyline';
import type { SunBlockers } from './site-sun-blockers';
import { type SunSample, seenFrom, skyViewOf } from './site-sunlight';
import type { PanelLight } from './string-sun';
import { dotOf } from './view-pin';

/**
 * The sun each panel keeps over the year. What stands round it is read from the
 * studio's one shade model, from the panel's own middle and by its own tilt; what the other rows take
 * is worked out from the rows themselves, over the panel's whole glass, because the model's march
 * starts a metre out.
 */

/** A row standing on its roof, as the sun meets it. */
export interface RowStanding {
  readonly row: Omit<PanelRow, 'id'>;
  readonly lay: RowLay;
  readonly ground: RowGround;
  /** How high its surface stands at a place of the picture. */
  readonly deck: Plane;
  /** From the picture's place to the shade model's, and how much higher the model stands it. */
  readonly step: { readonly by: GroundPoint; readonly liftM: number };
}

/** One panel's sun: what it keeps with no other row of its list, and what each of those near it takes. */
export interface PanelSun {
  readonly cell: number;
  /** 0 to 1: shade of walls, things, houses, trees, hills and the rows that stand already. */
  readonly alone: number;
  /** By the other row's place in the list: the share that row takes. */
  readonly lossBy: ReadonlyMap<number, number>;
  /** The share it keeps of each month's sun, January first, with every other row standing. */
  readonly months: readonly number[];
}

export interface RowSun {
  /** What the row's own tilt and direction make of the best plane's year: one for each side. */
  readonly planeShares: readonly number[];
  readonly panels: readonly PanelSun[];
}

const RADIANS = Math.PI / 180;
/** A row farther than this shades nothing worth counting. */
const ROW_REACH_M = 10;
/** The sun's way for each sample. */
export const towardOf = ({
  azimuthDeg,
  elevationDeg,
}: Pick<SunSample, 'azimuthDeg' | 'elevationDeg'>): Way => {
  const az = azimuthDeg * RADIANS;
  const el = elevationDeg * RADIANS;
  return {
    east: Math.sin(az) * Math.cos(el),
    north: Math.cos(az) * Math.cos(el),
    up: Math.sin(el),
  };
};

/** Where the middle of a row stands in the shade model. */
function middleOf({ row, lay, ground, deck, step }: RowStanding): Way {
  const square = (row.low.metres + lay.riseM / 2) / Math.cos(ground.slopeDeg * RADIANS);
  return {
    east: row.at.east + step.by.east,
    north: row.at.north + step.by.north,
    up: upOn(deck, row.at) + step.liftM + square,
  };
}

/** The sun's samples as one panel's glass meets them: how square, and whether what stands round lets it by. */
function sunsOn(normal: Way, samples: readonly Sample[]) {
  return samples.flatMap((sample) => {
    const square = dotOf(sample.toward, normal);
    return square <= 0 ? [] : [{ ...sample, weight: square }];
  });
}

interface Sample extends SunSample {
  /** Its place in the list of samples. */
  readonly at: number;
  readonly toward: Way;
  /** The tangent of its height. */
  readonly steep: number;
}

/** A panel's sun in each month, added up. */
const monthly = () => new Array<number>(MONTHS_PER_YEAR).fill(0);
function add(to: number[], month: number, sun: number): void {
  to[month] = (to[month] ?? 0) + sun;
}

/** What every other row takes of one panel's light, by the row's place in the list; `each` hears it by sample. */
function takenBy(
  suns: readonly Lit[],
  near: readonly Caster[],
  at: Way,
  lay: RowLay,
  places: readonly Way[],
  each: (sun: Lit, taking: number) => void,
): Map<number, number> {
  const taken = new Map<number, number>();
  for (const side of sidesNear(near, places)) {
    const highest = highestHidden(side.caster, at, lay);
    let loss = 0;
    for (const sun of suns) {
      if (sun.steep > highest) continue;
      const taking = (sun.left * placesShaded(side, sun.toward)) / GLASS_PLACES;
      loss += taking;
      each(sun, taking);
    }
    const { at: row } = side.caster;
    if (loss > 0) taken.set(row, (taken.get(row) ?? 0) + loss);
  }
  return taken;
}

/** A sample that reaches the panel, and what is left of it behind what stands round. */
type Lit = Sample & { readonly left: number };

/** One panel's sun; `light`: filled with what it gets at each sample, as a share of its year in full sun. */
function panelSun(
  input: {
    readonly blockers: SunBlockers | null;
    readonly skyShare: number;
    /** The sky's light at each sample, as a share of its year: more while the sun is high. */
    readonly skies: Float32Array;
  },
  { lay }: RowStanding,
  middle: Way,
  cell: number,
  suns: ReturnType<typeof sunsOn>,
  near: readonly Caster[],
  light: PanelLight | null,
): PanelSun {
  const at = addedTo(middle, cellPoint(lay, cell));
  const eye: Eye = { east: at.east, north: at.north, height: at.up };
  const skyline = input.blockers === null ? null : seenFrom(input.blockers, eye);
  const all = suns.reduce((sum, sun) => sum + sun.weight, 0);
  const [allIn, keptIn, takenIn] = [monthly(), monthly(), monthly()];
  for (const sun of suns) add(allIn, sun.month, sun.weight);
  const lit = suns.flatMap((sun) => {
    const pass = skyline === null ? 1 : sunPassOf(skyline, sun.elevationDeg, sun.azimuthDeg);
    return pass === 0 ? [] : [{ ...sun, left: sun.weight * pass }];
  });
  const kept = lit.reduce((sum, sun) => sum + sun.left, 0);
  const direct = 1 - input.skyShare;
  const sky = skyline === null ? 1 : skyViewOf(skyline);
  const get = (sun: Lit, much: number) => {
    if (light !== null) light[sun.at] = (light[sun.at] ?? 0) + (direct * much) / all;
  };
  light?.set(input.skies.map((part) => part * input.skyShare * sky));
  for (const sun of lit) {
    add(keptIn, sun.month, sun.left);
    get(sun, sun.left);
  }
  const taken = takenBy(lit, near, at, lay, glassPlaces(middle, lay, cell), (sun, taking) => {
    add(takenIn, sun.month, taking);
    get(sun, -taking);
  });
  const standing = taken.get(STANDS_ALREADY) ?? 0;
  taken.delete(STANDS_ALREADY);
  return {
    cell,
    alone: all === 0 ? 1 : direct * ((kept - standing) / all) + input.skyShare * sky,
    lossBy: new Map([...taken].map(([row, loss]) => [row, (direct * loss) / all])),
    months: allIn.map((sun, month) =>
      sun === 0
        ? 1
        : direct * Math.max(0, ((keptIn[month] ?? 0) - (takenIn[month] ?? 0)) / sun) +
          input.skyShare * sky,
    ),
  };
}

/** The place in the list of every row that stands already: it is none of those asked for. */
const STANDS_ALREADY = -1;

/** The rows as they shade one another: by a row's place, where its middle stands in the shade model, and the rows near it. */
export function rowsNearOf(
  rows: readonly RowStanding[],
  beside: readonly RowStanding[] = [],
): (i: number) => { readonly middle: Way; readonly near: readonly Caster[] } {
  const casters = [...rows, ...beside].map((standing, i): Caster => {
    const at = i < rows.length ? i : STANDS_ALREADY;
    const middle = middleOf(standing);
    const topUp = middle.up + standing.lay.riseM / 2;
    const { by } = standing.step;
    const ring = rowCorners(standing.row, standing.lay).map((p) => ({
      east: p.east + by.east,
      north: p.north + by.north,
    }));
    return { at, lay: standing.lay, middle, out: new Set(standing.row.out), topUp, ring };
  });
  const index = new NearIndex<Caster>(ROW_REACH_M);
  for (const caster of casters) index.add(caster.ring, caster);
  return (i) => {
    const { middle, ring, lay } = casters[i] as Caster;
    const lowUp = middle.up - lay.riseM / 2;
    const tent = lay.sides.length > 1;
    const near = [...index.near(grown(ring))].filter(
      (caster) => (caster.at !== i || tent) && caster.topUp > lowUp + 0.02,
    );
    return { middle, near };
  };
}

/** Each row's sun, in the order given; `beside`: rows that stand already, which only shade them. */
export function rowSunsOf(
  rows: readonly RowStanding[],
  blockers: SunBlockers | null,
  samples: readonly SunSample[],
  planeShare: PlaneShare,
  beside: readonly RowStanding[] = [],
  /** The list to fill with a panel's light at each sample, in the measure of its worth; `null`: nobody asks for this one's. */
  lightOf: (row: number, cell: number) => PanelLight | null = () => null,
): RowSun[] {
  const skyShare = blockers?.sky.share ?? 0;
  const suns = samples.map(
    (sample, at): Sample => ({
      ...sample,
      at,
      toward: towardOf(sample),
      steep: Math.tan(sample.elevationDeg * RADIANS),
    }),
  );
  const high = suns.reduce((sum, { toward }) => sum + toward.up, 0) || 1;
  const input = {
    blockers,
    skyShare,
    skies: Float32Array.from(suns, (sun) => sun.toward.up / high),
  };
  const nearOf = rowsNearOf(rows, beside);
  return rows.map((standing, i): RowSun => {
    const { lay, row } = standing;
    const { middle, near } = nearOf(i);
    const bySide = lay.sides.map((side) => sunsOn(side.normal, suns));
    const planeShares = lay.sides.map((side) => {
      const plane = planeOfNormal(side.normal);
      return planeShare(plane.tiltDeg, plane.facingDeg);
    });
    const panels = filledCells(row).map((cell) => {
      const { side } = cellPlace(lay, cell);
      const on = bySide[side] as ReturnType<typeof sunsOn>;
      const light = lightOf(i, cell);
      const sun = panelSun(input, standing, middle, cell, on, near, light);
      light?.set(light.map((share) => share * (planeShares[side] ?? 1)));
      return sun;
    });
    return { planeShares, panels };
  });
}

/** A ring's box, a row's reach wider. */
function grown(ring: readonly GroundPoint[]): readonly GroundPoint[] {
  const es = ring.map((p) => p.east);
  const ns = ring.map((p) => p.north);
  const [w, e] = [Math.min(...es) - ROW_REACH_M, Math.max(...es) + ROW_REACH_M];
  const [s, n] = [Math.min(...ns) - ROW_REACH_M, Math.max(...ns) + ROW_REACH_M];
  return [
    { east: w, north: s },
    { east: e, north: s },
    { east: e, north: n },
    { east: w, north: n },
  ];
}

/** A panel's own share with every row standing: its sun alone, less what the rows take. */
export const sunWithRows = (panel: PanelSun): number =>
  Math.max(0, panel.alone - [...panel.lossBy.values()].reduce((sum, loss) => sum + loss, 0));

const PERCENT = 100;
/** The least share of the sun that is not under a limit, as a share is printed: 84.5 % reads as 85 %. */
export const leastShareOf = (limitPercent: number): number => (limitPercent - 0.5) / PERCENT;
export const underSun = (share: number, limitPercent: number): boolean =>
  share < leastShareOf(limitPercent);
