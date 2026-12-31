import { type ProgramColour, type ProgramColours, SEE_THROUGH } from './program-colours';
import {
  type ActiveFace,
  type Placing,
  type ProgramGroup,
  type ProgramShape,
  partsIn,
} from './program-parts';
import type { V3 } from './steel-maker';

/**
 * A design as a COLLADA 1.4.1 file (`.dae`), which SketchUp opens: in metres, up is `z`, east is `x` and north is `y`. A shape
 * that many parts share is there once, so SketchUp makes one component of it.
 */

/** A name as the format wants it, as SketchUp checks before it opens a file: one word, that begins with a letter. */
export const daeName = (text: string): string =>
  text
    .replaceAll('×', 'x')
    .replace(/[^\p{L}\p{M}\p{Nd}._-]+/gu, '_')
    .replace(/^(?!\p{L})/u, '_');

/** To a hundredth of a millimetre. */
const number = (value: number): string => String(Math.round(value * 1e5) / 1e5 || 0);
const numbers = (values: readonly number[]): string => values.map(number).join(' ');
/** A way of a part, which its shape grows along: a section is some millimetres, so it needs more. */
const fine = (value: number): string => String(Math.round(value * 1e7) / 1e7 || 0);

const lightsOf = (hex: string): string =>
  [1, 3, 5].map((from) => number(Number.parseInt(hex.slice(from, from + 2), 16) / 255)).join(' ');

const HIDES = '0.35';

function effectOf(id: string, colour: ProgramColour, hex: string): string {
  const clear = SEE_THROUGH.has(colour)
    ? `<transparent opaque="A_ONE"><color>1 1 1 1</color></transparent><transparency><float>${HIDES}</float></transparency>`
    : '';
  return `<effect id="e-${id}"><profile_COMMON><technique sid="common"><lambert><diffuse><color>${lightsOf(hex)} 1</color></diffuse>${clear}</lambert></technique></profile_COMMON></effect>`;
}

const materialOf = (id: string, name: string): string =>
  `<material id="m-${id}" name="${name}"><instance_effect url="#e-${id}"/></material>`;

/** A shape: its points, and what is made of them. */
function meshOf(name: string, id: string, points: readonly V3[], made: string): string {
  return [
    `<geometry id="${id}" name="${daeName(name)}"><mesh>`,
    `<source id="${id}-p"><float_array id="${id}-a" count="${points.length * 3}">${points.map(numbers).join(' ')}</float_array>`,
    `<technique_common><accessor source="#${id}-a" count="${points.length}" stride="3"><param name="X" type="float"/><param name="Y" type="float"/><param name="Z" type="float"/></accessor></technique_common></source>`,
    `<vertices id="${id}-v"><input semantic="POSITION" source="#${id}-p"/></vertices>`,
    made,
    '</mesh></geometry>',
  ].join('');
}

function geometryOf({ name, solid: { points, triangles } }: ProgramShape, id: string): string {
  const made = `<triangles count="${triangles.length}" material="c"><input semantic="VERTEX" source="#${id}-v" offset="0"/><p>${triangles.map((each) => each.join(' ')).join(' ')}</p></triangles>`;
  return meshOf(name, id, points, made);
}

/** One face with its four corners: cut in two, a program may take it for two tables. */
const faceOf = ({ name, corners }: ActiveFace, id: string): string =>
  meshOf(
    name,
    id,
    corners,
    `<polylist count="1" material="c"><input semantic="VERTEX" source="#${id}-v" offset="0"/><vcount>4</vcount><p>0 1 2 3</p></polylist>`,
  );

/** A place as the four rows that the file wants. */
function matrixOf([right, deep, up, at]: Placing): string {
  const row = (axis: 0 | 1 | 2) =>
    `${[right, deep, up].map((way: V3) => fine(way[axis])).join(' ')} ${number(at[axis])}`;
  return `<matrix>${row(0)} ${row(1)} ${row(2)} 0 0 0 1</matrix>`;
}

const drawnBy = (id: string, material: string): string =>
  `<instance_geometry url="#${id}"><bind_material><technique_common><instance_material symbol="c" target="#m-${material}"/></technique_common></bind_material></instance_geometry>`;

export function programDae(
  groups: readonly ProgramGroup[],
  {
    name,
    colours,
    madeAt,
    faces = [],
  }: {
    readonly name: string;
    readonly colours: ProgramColours;
    readonly madeAt: Date;
    /** The glass, for a program that counts the sun on it. */
    readonly faces?: readonly ActiveFace[];
  },
): string {
  const parts = partsIn(groups);
  const used = [...new Set(parts.map(({ colour }) => colour))];
  const shapes = new Map(
    [...new Set(parts.map(({ shape }) => shape))].map((shape, i) => [shape, `g${i}`]),
  );
  const nodeOf = (label: string, inside: string): string =>
    `<node name="${daeName(label)}">${inside}</node>`;
  const groupOf = (group: ProgramGroup): string =>
    nodeOf(
      group.name,
      [
        ...group.parts.map(({ name: label, shape, at, colour }) =>
          nodeOf(
            label,
            `${at === null ? '' : matrixOf(at)}${drawnBy(shapes.get(shape) ?? '', colour)}`,
          ),
        ),
        ...group.groups.filter((under) => partsIn([under]).length > 0).map(groupOf),
      ].join('\n'),
    );
  const day = madeAt.toISOString();
  const active = new Map(
    [...new Set(faces.map(({ material }) => material))].map((material, i) => [material, `a${i}`]),
  );
  const actives = [...active];
  return [
    '<?xml version="1.0" encoding="utf-8"?>',
    '<COLLADA xmlns="http://www.collada.org/2005/11/COLLADASchema" version="1.4.1">',
    `<asset><contributor><authoring_tool>Raylinea</authoring_tool></contributor><created>${day}</created><modified>${day}</modified><unit name="meter" meter="1"/><up_axis>Z_UP</up_axis></asset>`,
    `<library_effects>${[
      ...used.map((colour) => effectOf(colour, colour, colours[colour])),
      ...actives.map(([, id]) => effectOf(id, 'panel', colours.panel)),
    ].join('\n')}</library_effects>`,
    `<library_materials>${[
      ...used.map((colour) => materialOf(colour, colour)),
      ...actives.map(([material, id]) => materialOf(id, material)),
    ].join('\n')}</library_materials>`,
    `<library_geometries>${[
      ...[...shapes].map(([shape, id]) => geometryOf(shape, id)),
      ...faces.map((face, i) => faceOf(face, `f${i}`)),
    ].join('\n')}</library_geometries>`,
    `<library_visual_scenes><visual_scene id="scene" name="${daeName(name)}">${[
      ...groups.map(groupOf),
      ...faces.map((face, i) =>
        nodeOf(face.name, drawnBy(`f${i}`, active.get(face.material) ?? '')),
      ),
    ].join('\n')}</visual_scene></library_visual_scenes>`,
    '<scene><instance_visual_scene url="#scene"/></scene>',
    '</COLLADA>',
    '',
  ].join('\n');
}
