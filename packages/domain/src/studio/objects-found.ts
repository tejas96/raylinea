import { foundKeyOf } from './found-things';
import type { GroundPoint } from './ground';
import { oneEach, runsOff } from './objects-found-bump-checks';
import {
  at,
  boxOf,
  type Cell,
  canShade,
  type FinderInput,
  type FinderRoof,
  heightOf,
  inBox,
  partsOf,
  type Suns,
  sunsOf,
} from './objects-found-reads';
import { treesOf } from './objects-found-trees';
import { pointInside } from './roof-shape';
import type { HeightGrid, SiteBuilding } from './site-data';
import { type FoundObject, type ObjectKind, objectTypeByHeight } from './site-objects';

/**
 * The finder (chunk 4): the things that can shade the roof, read from the site data
 * the design already has — no new call. Trees and bushes stand off every building above the
 * ground; neighbours are the scan's buildings that are not the house; bumps stand on a roof above
 * its deck. Each keeps its true size from the scan and a ring: sure, or check. A thing is offered
 * only when it can shade a roof on 21 Dec, 21 Mar or 21 Jun, any hour from 8:00 to 17:00.
 */

/** A bump stands this far above its roof's deck. */
const BUMP_M = 0.6;
/** Cells this close to a roof's edge are its parapet, never a bump. */
const EDGE_M = 0.6;
const BUMP_MIN_M2 = 0.5;
/** A thing on a roof stands lower than this over it; past it is a tree's crown or a mast. */
const BUMP_TOP_M = 6;
/** A raised part wider than this is a roof level, the Roof step's. */
const BUMP_MAX_M2 = 15;
/** A neighbour's outline keeps at most this many corners (`OBJECT_OUTLINE_CORNERS_MAX`). */
const OUTLINE_CORNERS = 24;

/** At most `OUTLINE_CORNERS` corners: the least turning corners go first. */
function outlineKept(outline: readonly GroundPoint[]): GroundPoint[] {
  const kept = [...outline];
  while (kept.length > OUTLINE_CORNERS) {
    let least = 0;
    let leastArea = Number.POSITIVE_INFINITY;
    kept.forEach((p, i) => {
      const a = kept[(i + kept.length - 1) % kept.length] as GroundPoint;
      const b = kept[(i + 1) % kept.length] as GroundPoint;
      const area = Math.abs(
        (p.east - a.east) * (b.north - a.north) - (b.east - a.east) * (p.north - a.north),
      );
      if (area < leastArea) {
        leastArea = area;
        least = i;
      }
    });
    kept.splice(least, 1);
  }
  return kept;
}

/** A scan building that is not the house, as a found neighbour: a plain block at its height. */
function neighbourOf(input: Pick<FinderInput, 'areas' | 'own'>, building: SiteBuilding) {
  const box = boxOf(building.outline);
  const middle = { east: (box.west + box.east) / 2, north: (box.south + box.north) / 2 };
  if (input.own.some((outline) => inBox(middle, boxOf(outline)))) return null;
  const height = building.heightM ?? scanTopOf(input, building) - building.groundM;
  if (!(height > 1)) return null;
  const found: FoundObject = {
    key: foundKeyOf('neighbour', middle),
    kind: 'neighbour',
    at: middle,
    width: box.east - box.west,
    depth: box.north - box.south,
    height,
    footM: building.groundM,
    outline: outlineKept(building.outline),
    roof: null,
    sure: true,
  };
  return { found, radius: Math.hypot(box.east - box.west, box.north - box.south) / 2 };
}

/** The scan's buildings that are not the house and can shade a roof: plain blocks at their height. */
function neighboursOf(input: FinderInput, suns: Suns): FoundObject[] {
  return input.buildings.flatMap((building) => {
    const block = neighbourOf(input, building);
    if (block === null) return [];
    const { found, radius } = block;
    return canShade(found.at, radius, found.footM + found.height, input.roofs, suns) ? [found] : [];
  });
}

/**
 * A neighbour by hand (frame 9): the scan building a line of sight meets — the
 * highest whose outline it crosses at its top — as a block with the scan's outline and height;
 * `null` on the house itself, between buildings, or with no scan.
 */
export function buildingAt(
  input: Pick<FinderInput, 'areas' | 'own' | 'buildings'>,
  sight: (heightM: number) => GroundPoint | null,
): FoundObject | null {
  let best: FoundObject | null = null;
  for (const building of input.buildings) {
    const block = neighbourOf(input, building);
    if (block === null) continue;
    const top = block.found.footM + block.found.height;
    const at = sight(top);
    if (at === null || !pointInside(at, building.outline)) continue;
    if (best === null || top > best.footM + best.height) best = block.found;
  }
  return best;
}

/** The tallest the scan stands inside a building's outline. */
function scanTopOf(input: Pick<FinderInput, 'areas'>, building: SiteBuilding): number {
  let top = Number.NEGATIVE_INFINITY;
  const box = boxOf(building.outline);
  for (const { surround: grid } of input.areas) {
    for (let r = 0; r < grid.rows; r += 1) {
      for (let c = 0; c < grid.cols; c += 1) {
        const p = at(grid, { c, r });
        if (inBox(p, box) && pointInside(p, building.outline))
          top = Math.max(top, heightOf(grid, c, r));
      }
    }
  }
  return top;
}

/**
 * What a bump on a roof is, by its size: a tank — flat, on a concrete base or on a steel stand, by
 * its height — a stair or lift room, or a box to check.
 */
function bumpKind(areaM2: number, height: number): { kind: ObjectKind; sure: boolean } {
  if (areaM2 >= 5 && height >= 2 && height <= 3.8) return { kind: 'stair_room', sure: false };
  // A tank over 2.4 m is likely on a stand, but a small headroom or chimney stands as tall: check it.
  if (areaM2 <= 3.5 && height >= 0.8 && height <= 3.4)
    return { kind: objectTypeByHeight('water_tank', height), sure: height >= 1 && height <= 2.4 };
  return { kind: 'other_box', sure: false };
}

/** The distance from a point to a ring's nearest side. */
function edgeFar(p: GroundPoint, ring: readonly GroundPoint[]): number {
  let far = Number.POSITIVE_INFINITY;
  ring.forEach((a, i) => {
    const b = ring[(i + 1) % ring.length] as GroundPoint;
    const de = b.east - a.east;
    const dn = b.north - a.north;
    const t = Math.max(
      0,
      Math.min(1, ((p.east - a.east) * de + (p.north - a.north) * dn) / (de * de + dn * dn || 1)),
    );
    far = Math.min(far, Math.hypot(p.east - (a.east + t * de), p.north - (a.north + t * dn)));
  });
  return far;
}

/** A roof's cells off its parapet, with a height: the deck and what stands on it. */
function roofCells(grid: HeightGrid, roof: FinderRoof): number[] {
  const box = boxOf(roof.corners);
  const inside: number[] = [];
  for (let r = 0; r < grid.rows; r += 1) {
    for (let c = 0; c < grid.cols; c += 1) {
      const p = at(grid, { c, r });
      const onDeck =
        inBox(p, box) && pointInside(p, roof.corners) && edgeFar(p, roof.corners) >= EDGE_M;
      if (onDeck && Number.isFinite(heightOf(grid, c, r))) inside.push(r * grid.cols + c);
    }
  }
  return inside;
}

/** One bump as a found thing, sized from its cells above the deck. */
function bumpOf(
  grid: HeightGrid,
  part: readonly Cell[],
  deck: number,
  roof: FinderRoof,
): FoundObject | null {
  const areaM2 = part.length * grid.stepM * grid.stepM;
  if (areaM2 < BUMP_MIN_M2 || areaM2 > BUMP_MAX_M2) return null;
  const b = boxOf(
    part.map((cell) => at(grid, cell)),
    grid.stepM / 2,
  );
  const top = Math.max(...part.map((cell) => heightOf(grid, cell.c, cell.r)));
  const middle = { east: (b.west + b.east) / 2, north: (b.south + b.north) / 2 };
  const { kind, sure } = bumpKind(areaM2, top - deck);
  return {
    key: foundKeyOf(kind, middle),
    kind,
    at: middle,
    width: b.east - b.west,
    depth: b.north - b.south,
    height: top - deck,
    footM: deck,
    outline: null,
    roof: roof.id,
    sure,
  };
}

/**
 * The bumps on one roof in one grid: what stands above its deck — the roof's own top, which its
 * height was read from — and no higher than a thing on a roof stands. A raised part as wide as a
 * room level is the Roof step's to draw, never a thing here.
 */
function bumpsOn(grid: HeightGrid, roof: FinderRoof): FoundObject[] {
  const mask = new Uint8Array(grid.heights.length);
  for (const i of roofCells(grid, roof)) {
    const rise = (grid.heights[i] as number) - roof.topM;
    if (rise > BUMP_M && rise < BUMP_TOP_M) mask[i] = 1;
  }
  // A raised part that runs on past the roof is a neighbour's wall it meets, never a thing on it.
  return partsOf(mask, grid.cols, grid.rows).flatMap((part) => {
    const bump = bumpOf(grid, part, roof.topM, roof);
    return bump === null || runsOff(grid, part, roof) ? [] : [bump];
  });
}

/**
 * The bumps on each roof: what stands above its deck, its parapet left out. A bump a higher roof is
 * drawn over — a stair room taken to the Roof step — is that roof's, never offered again; a tank
 * standing on that stair room is the room's own bump.
 */
function bumpsOf(input: FinderInput): FoundObject[] {
  return oneEach(
    input.roofs.flatMap((roof) =>
      input.areas.flatMap(({ grid }) =>
        bumpsOn(grid, roof).filter(
          (bump) =>
            !input.roofs.some(
              (other) =>
                other !== roof && other.topM > roof.topM && pointInside(bump.at, other.corners),
            ),
        ),
      ),
    ),
  );
}

/** The roof a point lies on: the highest whose outline holds it, a stair room over its roof. */
const roofUnder = (roofs: readonly FinderRoof[], point: GroundPoint) =>
  roofs
    .filter((roof) => pointInside(point, roof.corners))
    .reduce<FinderRoof | undefined>(
      (top, roof) => (top === undefined || roof.topM > top.topM ? roof : top),
      undefined,
    );

/** A tap names what stands this far over its roof's deck: lower than the finder's own reach. */
const TAP_BUMP_M = 0.3;
/** A tap a little off a bump still finds it, this many cells away at most. */
const TAP_CELLS = 2;

/** The cell under a point, and whether the grid holds it. */
function cellAt(grid: HeightGrid, p: GroundPoint): number | null {
  const c = Math.floor((p.east - grid.west) / grid.stepM);
  const r = Math.floor((p.north - grid.south) / grid.stepM);
  return c < 0 || r < 0 || c >= grid.cols || r >= grid.rows ? null : r * grid.cols + c;
}

/** The marked cell nearest the tap's, within a few cells; `null` with none. */
function seedNear(mask: Uint8Array, grid: HeightGrid, tapped: number): number | null {
  const c0 = tapped % grid.cols;
  const r0 = (tapped - c0) / grid.cols;
  let best: { k: number; far: number } | null = null;
  for (let dr = -TAP_CELLS; dr <= TAP_CELLS; dr += 1) {
    for (let dc = -TAP_CELLS; dc <= TAP_CELLS; dc += 1) {
      const c = c0 + dc;
      const r = r0 + dr;
      const k = r * grid.cols + c;
      if (c < 0 || r < 0 || c >= grid.cols || r >= grid.rows || mask[k] !== 1) continue;
      const far = Math.hypot(dc, dr);
      if (best === null || far < best.far) best = { k, far };
    }
  }
  return best?.k ?? null;
}

/**
 * Tap a bump (frame 8): what the scan shows raised on a roof where a tap lands — its
 * kind by its size and its true size, read as the finder reads a bump, from a lower rise; `null` off
 * every roof, on the flat deck, or with no height data there.
 */
export function bumpAt(
  input: Pick<FinderInput, 'areas' | 'roofs'>,
  point: GroundPoint,
): FoundObject | null {
  const roof = roofUnder(input.roofs, point);
  if (roof === undefined) return null;
  for (const { grid } of input.areas) {
    const tapped = cellAt(grid, point);
    if (tapped === null) continue;
    const mask = new Uint8Array(grid.heights.length);
    for (const i of roofCells(grid, roof)) {
      const rise = (grid.heights[i] as number) - roof.topM;
      if (rise > TAP_BUMP_M && rise < BUMP_TOP_M) mask[i] = 1;
    }
    const seed = seedNear(mask, grid, tapped);
    if (seed === null) continue;
    const seedCell = { c: seed % grid.cols, r: Math.floor(seed / grid.cols) };
    const part = partsOf(mask, grid.cols, grid.rows).find((each) =>
      each.some((cell) => cell.c === seedCell.c && cell.r === seedCell.r),
    );
    if (part !== undefined) return bumpOf(grid, part, roof.topM, roof);
  }
  return null;
}

/** Every thing found that can shade the roofs, in the order trees, neighbours, then bumps. */
export function foundObjectsOf(input: FinderInput): readonly FoundObject[] {
  if (input.areas.length === 0 || input.roofs.length === 0) return [];
  const suns = sunsOf(input.place, input.year);
  const all = [...treesOf(input, suns), ...neighboursOf(input, suns), ...bumpsOf(input)];
  // Each place once: the first find there wins.
  return [...new Map(all.reverse().map((thing) => [thing.key, thing])).values()].reverse();
}
