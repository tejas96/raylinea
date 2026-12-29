import type { SpotFamilies, SpotFamily, SteelPartsDrawn } from '@raylinea/data/react';
import { MM_PER_M, STEEL_LYING_BARS } from '@raylinea/domain';
import { type BufferGeometry, type InstancedMesh, Matrix4 } from 'three';
import { type RowCost, type RowLooks, showsLying, showsTrue, showsWhole } from './steel-detail';
import {
  angleCleatOf,
  barMatrixOf,
  boxDropOf,
  cleatMatrixOf,
  familyAt,
  plainBarOf,
  sectionBarOf,
  spotMatrixOf,
  spotShapesOf,
  trianglesOf,
} from './steel-meshes';

/**
 * The steel's meshes, filled by the looks: each section's true bars, the plain boxes,
 * and the small parts — the feet stay on a plain box's table, a bolt or a clamp only on a true one. A
 * cleat cut from an angle is a short piece of that section, so it joins its section's own mesh.
 */

/** A plain box with no section of its own (a shield strip): its width and height, in metres. */
const STRIP_WIDE_M = 0.02;
const STRIP_THIN_M = 0.002;
/** A bar whose section the frame does not name, in triangles: a plain box. */
const BOX_TRIANGLES = 12;
/** At most this many sections take a draw of their own at once; the rest join the plain boxes. */
const SECTIONS_DRAWN = 10;
export const FAMILIES: readonly SpotFamily[] = [
  'block',
  'plate',
  'flat',
  'angle',
  'bolt',
  'clamp',
  'small',
];
/** The small parts a plain box's table still shows: the feet, which stand far larger than a bolt. */
export const FAR_FAMILIES: ReadonlySet<SpotFamily> = new Set(['block', 'plate']);

/** The meshes the looks fill: one for each section, the plain boxes, one for each kind of small part. */
export interface SteelMeshes {
  readonly sections: (InstancedMesh | null)[];
  plain: InstancedMesh | null;
  readonly spots: Partial<Record<SpotFamily, InstancedMesh | null>>;
}

export interface Shapes {
  readonly sections: readonly BufferGeometry[];
  readonly plain: BufferGeometry;
  readonly spots: Readonly<Record<SpotFamily, BufferGeometry>>;
  /** Each table's triangles (`RowCost`). */
  readonly rowCost: RowCost;
}

export function shapesOf(parts: SteelPartsDrawn, families: SpotFamilies): Shapes {
  const sections = parts.sizes.map(sectionBarOf);
  const spots = spotShapesOf();
  const plain = plainBarOf();
  const each = sections.map(trianglesOf);
  const box = trianglesOf(plain);
  const spot = Object.fromEntries(
    FAMILIES.map((family) => [family, trianglesOf(spots[family])]),
  ) as Record<SpotFamily, number>;
  const none = () => parts.rows.map(() => 0);
  const cost = { true: none(), box: none(), lying: none() };
  const add = (to: number[], row: number, triangles: number) => {
    to[row] = (to[row] ?? 0) + triangles;
  };
  for (let i = 0; i < parts.bars.count; i++) {
    const row = parts.bars.row[i] as number;
    add(cost.true, row, each[parts.bars.size[i] as number] ?? BOX_TRIANGLES);
    add(cost.box, row, box);
    if (STEEL_LYING_BARS.has(parts.bars.kind[i] as number)) add(cost.lying, row, box);
  }
  for (let i = 0; i < parts.spots.count; i++) {
    const row = parts.spots.row[i] as number;
    const family = familyAt(parts, families, i);
    if (family === null) continue;
    const angle = angleCleatOf(parts, families, i);
    add(cost.true, row, angle === null ? spot[family] : (each[angle] ?? 0));
    if (FAR_FAMILIES.has(family)) add(cost.box, row, spot[family]);
  }
  return { sections, plain, spots, rowCost: cost };
}

/**
 * How many bars and angle cleats each section holds, and how many small parts each family — an angle
 * cleat counted in its family too, where it stands while its section has no draw of its own.
 */
export function roomsOf(parts: SteelPartsDrawn, families: SpotFamilies) {
  const sections = parts.sizes.map(() => 0);
  for (let i = 0; i < parts.bars.count; i++) {
    const size = parts.bars.size[i] as number;
    if (size < sections.length) sections[size] = (sections[size] ?? 0) + 1;
  }
  const spots = Object.fromEntries(FAMILIES.map((family) => [family, 0])) as Record<
    SpotFamily,
    number
  >;
  for (let i = 0; i < parts.spots.count; i++) {
    const family = familyAt(parts, families, i);
    if (family === null) continue;
    spots[family] += 1;
    const angle = angleCleatOf(parts, families, i);
    if (angle !== null) sections[angle] = (sections[angle] ?? 0) + 1;
  }
  return { sections, spots };
}

/**
 * The sections that keep a draw of their own: the ones with the most true bars and angle cleats in
 * sight, at most ten.
 */
function drawnSections(
  parts: SteelPartsDrawn,
  families: SpotFamilies,
  looks: RowLooks,
): ReadonlySet<number> {
  const seen = parts.sizes.map(() => 0);
  const { bars, spots } = parts;
  for (let i = 0; i < bars.count; i++) {
    const size = bars.size[i] as number;
    if (showsTrue(looks, bars.row[i] as number)) seen[size] = (seen[size] ?? 0) + 1;
  }
  for (let i = 0; i < spots.count; i++) {
    const angle = angleCleatOf(parts, families, i);
    if (angle !== null && showsTrue(looks, spots.row[i] as number))
      seen[angle] = (seen[angle] ?? 0) + 1;
  }
  const most = seen
    .map((count, size) => ({ count, size }))
    .filter(({ count }) => count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, SECTIONS_DRAWN);
  return new Set(most.map(({ size }) => size));
}

/** Bar `i` shows as a plain box: its table whole, or its panels lie on it. */
const barShows = ({ bars }: SteelPartsDrawn, i: number, looks: RowLooks): boolean =>
  showsWhole(looks, bars.row[i] as number) ||
  (showsLying(looks, bars.row[i] as number) && STEEL_LYING_BARS.has(bars.kind[i] as number));

/**
 * Each section's true bars and the plain boxes; how many went to each. A plain box takes its bar's
 * size, widened to its table's least, so a bar far off thins to no less than a line on the screen.
 */
function fillBars(
  parts: SteelPartsDrawn,
  looks: RowLooks,
  meshes: SteelMeshes,
  drawn: ReadonlySet<number>,
  matrix: Matrix4,
) {
  const counts = parts.sizes.map(() => 0);
  let plain = 0;
  const { bars, sizes } = parts;
  for (let i = 0; i < bars.count; i++) {
    const row = bars.row[i] as number;
    const size = bars.size[i] as number;
    const section = sizes[size];
    const own = meshes.sections[size];
    if (showsTrue(looks, row) && drawn.has(size) && own != null && section !== undefined) {
      own.setMatrixAt(counts[size] ?? 0, barMatrixOf(parts, i, 1, 1, matrix));
      counts[size] = (counts[size] ?? 0) + 1;
    } else if (barShows(parts, i, looks) && meshes.plain !== null) {
      const [b, h] =
        section === undefined
          ? [STRIP_WIDE_M, STRIP_THIN_M]
          : [section.b / MM_PER_M, section.h / MM_PER_M];
      const least = looks.leastM[row] ?? 0;
      meshes.plain.setMatrixAt(
        plain++,
        barMatrixOf(parts, i, Math.max(b, least), Math.max(h, least), matrix, boxDropOf(h, least)),
      );
    }
  }
  return { counts, plain };
}

/** The sections that keep a draw of their own, and how many each holds so far. */
interface SectionsFilled {
  readonly drawn: ReadonlySet<number>;
  readonly counts: number[];
}

/** Small part `i` laid in its section's own mesh when it is an angle cleat that has one; `false` else. */
function fillAngle(
  parts: SteelPartsDrawn,
  i: number,
  angle: number | null,
  { meshes, sections }: { readonly meshes: SteelMeshes; readonly sections: SectionsFilled },
  matrix: Matrix4,
): boolean {
  const own = angle === null || !sections.drawn.has(angle) ? null : meshes.sections[angle];
  if (angle === null || own == null) return false;
  own.setMatrixAt(sections.counts[angle] ?? 0, cleatMatrixOf(parts, i, matrix));
  sections.counts[angle] = (sections.counts[angle] ?? 0) + 1;
  return true;
}

/**
 * The small parts: the feet on every table drawn, a bolt or a clamp only on a true one; an angle
 * cleat in its section's mesh after its bars (`sections`, the counts each holds so far).
 */
function fillSpots(
  parts: SteelPartsDrawn,
  families: SpotFamilies,
  looks: RowLooks,
  meshes: SteelMeshes,
  sections: SectionsFilled,
  matrix: Matrix4,
) {
  const counts: Partial<Record<SpotFamily, number>> = {};
  const { spots } = parts;
  for (let i = 0; i < spots.count; i++) {
    const family = familyAt(parts, families, i);
    if (family === null) continue;
    const row = spots.row[i] as number;
    const shown = showsTrue(looks, row) || (showsWhole(looks, row) && FAR_FAMILIES.has(family));
    const angle = shown ? angleCleatOf(parts, families, i) : null;
    if (!shown || fillAngle(parts, i, angle, { meshes, sections }, matrix)) continue;
    const mesh = meshes.spots[family];
    if (mesh == null) continue;
    const n = counts[family] ?? 0;
    mesh.setMatrixAt(n, spotMatrixOf(parts, i, family, matrix));
    counts[family] = n + 1;
  }
  return counts;
}

/** A mesh holds this many of its parts now; an empty one is not drawn at all, so it costs no call. */
function filled(mesh: InstancedMesh | null | undefined, count: number) {
  if (mesh == null) return;
  mesh.count = count;
  mesh.visible = count > 0;
  mesh.instanceMatrix.needsUpdate = true;
}

/** Fill each mesh with the parts of the tables its look shows. */
export function fill(
  parts: SteelPartsDrawn,
  families: SpotFamilies,
  looks: RowLooks,
  meshes: SteelMeshes,
) {
  const matrix = new Matrix4();
  const drawn = drawnSections(parts, families, looks);
  const bars = fillBars(parts, looks, meshes, drawn, matrix);
  const spots = fillSpots(parts, families, looks, meshes, { drawn, counts: bars.counts }, matrix);
  for (const [size, mesh] of meshes.sections.entries()) filled(mesh, bars.counts[size] ?? 0);
  filled(meshes.plain, bars.plain);
  for (const family of FAMILIES) filled(meshes.spots[family], spots[family] ?? 0);
}
