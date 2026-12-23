import type { PanelRowShown } from '@raylinea/data/react';
import { BufferGeometry, Float32BufferAttribute } from 'three';

/**
 * A very big site's panels (plan §10): every run of them side by side is one slab, with the
 * picture of one panel repeated along it, so a hundred thousand panels are a few thousand triangles in
 * one draw. A row with panels taken out is drawn as its runs.
 */

const AXES = 3;
const HALF = 0.5;
/** A panel this many widths on from the last one starts a run of its own. */
const NEXT_WITHIN = 1.5;
/** Panels this near in height up the tilt are of one tier, in panels. */
const SAME_TIER = 0.5;
/** The attribute that says which way is out of the slab at each of its corners, in space. */
export const SLAB_OUTWARD = 'hgOutward';

type Model = PanelRowShown['model'];
type Placed = {
  readonly a: number;
  readonly u: number;
  readonly at: Model['panels'][number]['at'];
};

/** The runs of one side of a row: panels of one tier that stand side by side. */
function runsOf({ model, size }: PanelRowShown, side: number): readonly (readonly Placed[])[] {
  const ways = model.sides[side] as Model['sides'][number];
  const panels = model.panels.filter((panel) => panel.side === side);
  const [first] = panels;
  if (first === undefined) return [];
  const along = (way: Model['sides'][number]['along'], at: Placed['at']) =>
    way.east * (at.east - first.at.east) +
    way.north * (at.north - first.at.north) +
    way.up * (at.up - first.at.up);
  const placed = panels
    .map(({ at }): Placed => ({ a: along(ways.along, at), u: along(ways.up, at), at }))
    .sort((p, q) => (Math.abs(p.u - q.u) > size.upM * SAME_TIER ? p.u - q.u : p.a - q.a));
  const runs: Placed[][] = [];
  for (const panel of placed) {
    const last = runs.at(-1)?.at(-1);
    const beside =
      last !== undefined &&
      Math.abs(last.u - panel.u) <= size.upM * SAME_TIER &&
      panel.a - last.a <= size.alongM * NEXT_WITHIN;
    if (beside) runs.at(-1)?.push(panel);
    else runs.push([panel]);
  }
  return runs;
}

/** Every run of the rows as one slab; `flatM`: lying on the map at this height, `null` in 3D. */
export function slabGeometryOf(rows: readonly PanelRowShown[], flatM: number | null) {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const outward: number[] = [];
  const indices: number[] = [];
  for (const row of rows) {
    row.model.sides.forEach(({ along, up, normal }, side) => {
      for (const run of runsOf(row, side)) {
        const [from, to] = [run[0] as Placed, run.at(-1) as Placed];
        const base = positions.length / AXES;
        const corner = ({ at }: Placed, a: number, u: number) => {
          const [da, du] = [a * row.size.alongM, u * row.size.upM];
          positions.push(
            at.east + along.east * da + up.east * du,
            flatM ?? at.up + along.up * da + up.up * du,
            -(at.north + along.north * da + up.north * du),
          );
          normals.push(...(flatM === null ? [normal.east, normal.up, -normal.north] : [0, 1, 0]));
          const [sa, su] = [Math.sign(a), Math.sign(u)];
          outward.push(
            along.east * sa + up.east * su,
            along.up * sa + up.up * su,
            -(along.north * sa + up.north * su),
          );
        };
        corner(from, -HALF, -HALF);
        corner(to, HALF, -HALF);
        corner(to, HALF, HALF);
        corner(from, -HALF, HALF);
        // The picture's own upright way is a panel's long side.
        const n = run.length;
        uvs.push(
          ...(row.way === 'sideways'
            ? [...[0, 0], ...[0, n], ...[1, n], ...[1, 0]]
            : [...[0, 0], ...[n, 0], ...[n, 1], ...[0, 1]]),
        );
        // Two triangles over its four corners, in turn.
        const [a, b, c, d] = [base, base + 1, base + 2, base + 2 + 1];
        indices.push(a, c, b, a, d, c);
      }
    });
  }
  const made = new BufferGeometry();
  made.setAttribute('position', new Float32BufferAttribute(positions, AXES));
  made.setAttribute('normal', new Float32BufferAttribute(normals, AXES));
  made.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  made.setAttribute(SLAB_OUTWARD, new Float32BufferAttribute(outward, AXES));
  made.setIndex(indices);
  return made;
}
