import { type ProgramColour, type ProgramColours, SEE_THROUGH } from './program-colours';
import { type Placing, type ProgramGroup, type ProgramPart, partsIn } from './program-parts';
import { plus3, times3, type V3 } from './steel-maker';

/**
 * A design as one binary glTF 2.0 file (`.glb`), which every 3D viewer opens. All parts of one group are one mesh, with
 * one piece for each colour, so a large site opens fast on a phone. glTF has up as `y`: the root turns the design for it.
 */

const UINT16 = 5123;
const UINT32 = 5125;
const FLOAT32 = 5126;
const CORNERS_BUFFER = 34962;
const TRIANGLES_BUFFER = 34963;
const WORD = 4;
const HEAD_BYTES = 12;
const CHUNK_HEAD_BYTES = 8;
const GLTF = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;
const SPACE = 0x20;
/** A mesh with no more corners than this needs only half the bytes for its triangles. */
const SHORT = 65_535;
/** How much of what is behind a see-through part is hidden. */
const SEEN_THROUGH = 0.35;

const wordsOf = (bytes: number): number => Math.ceil(bytes / WORD);

/** A place in a shape, where its part stands. */
export const placedAt = (at: Placing | null, point: V3): V3 => {
  if (at === null) return point;
  const [right, deep, up, from] = at;
  return plus3(
    from,
    plus3(times3(right, point[0]), plus3(times3(deep, point[1]), times3(up, point[2]))),
  );
};

/** A colour's share of light, 0 to 1, as glTF counts it: not as a screen writes it. */
function lightOf(hex: string, from: number): number {
  const share = Number.parseInt(hex.slice(from, from + 2), 16) / 255;
  const light = share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  return Math.round(light * 1e4) / 1e4;
}

const materialOf = (colour: ProgramColour, hex: string) => {
  const clear = SEE_THROUGH.has(colour);
  return {
    name: colour,
    doubleSided: true,
    pbrMetallicRoughness: {
      baseColorFactor: [...[1, 3, 5].map((from) => lightOf(hex, from)), clear ? SEEN_THROUGH : 1],
      metallicFactor: 0,
      roughnessFactor: colour === 'panel' ? 0.35 : 0.9,
    },
    ...(clear ? { alphaMode: 'BLEND' } : {}),
  };
};

/** The corners and the triangles of some parts as one list each, and the box round them. */
function meshOf(parts: readonly ProgramPart[]) {
  const corners = parts.reduce((sum, { shape }) => sum + shape.solid.points.length, 0);
  const triangles = parts.reduce((sum, { shape }) => sum + shape.solid.triangles.length, 0);
  const points = new Float32Array(corners * 3);
  const places = corners <= SHORT ? new Uint16Array(triangles * 3) : new Uint32Array(triangles * 3);
  const [least, most] = [
    [Infinity, Infinity, Infinity],
    [-Infinity, -Infinity, -Infinity],
  ];
  let [corner, place] = [0, 0];
  for (const { shape, at } of parts) {
    const from = corner;
    for (const point of shape.solid.points) {
      points.set(placedAt(at, point), corner * 3);
      for (const axis of [0, 1, 2]) {
        const value = points[corner * 3 + axis] as number;
        least[axis] = Math.min(least[axis] as number, value);
        most[axis] = Math.max(most[axis] as number, value);
      }
      corner += 1;
    }
    for (const triangle of shape.solid.triangles) {
      places.set(
        triangle.map((each) => each + from),
        place,
      );
      place += 3;
    }
  }
  return { points, places, least, most };
}

type List = Float32Array | Uint16Array | Uint32Array;

/** What a glTF file points at: its lists of numbers, one after another, and the meshes made of them. */
class Meshes {
  readonly lists: List[] = [];
  readonly views: object[] = [];
  readonly accessors: object[] = [];
  readonly meshes: object[] = [];
  readonly colours: ProgramColour[] = [];
  bytes = 0;

  private list(list: List, target: number, more: object): number {
    this.views.push({ buffer: 0, byteOffset: this.bytes, byteLength: list.byteLength, target });
    this.accessors.push({ bufferView: this.views.length - 1, ...more });
    this.lists.push(list);
    // Each list starts at a whole word.
    this.bytes += wordsOf(list.byteLength) * WORD;
    return this.accessors.length - 1;
  }

  private colour(colour: ProgramColour): number {
    const at = this.colours.indexOf(colour);
    return at >= 0 ? at : this.colours.push(colour) - 1;
  }

  /** One mesh of some parts, a piece for each colour. */
  add(name: string, parts: readonly ProgramPart[]): number {
    const colours = [...new Set(parts.map(({ colour }) => colour))];
    const primitives = colours.map((colour) => {
      const { points, places, least, most } = meshOf(
        parts.filter((part) => part.colour === colour),
      );
      const count = points.length / 3;
      return {
        attributes: {
          POSITION: this.list(points, CORNERS_BUFFER, {
            ...{ componentType: FLOAT32, count, type: 'VEC3', min: least, max: most },
          }),
        },
        indices: this.list(places, TRIANGLES_BUFFER, {
          ...{ count: places.length, type: 'SCALAR' },
          componentType: places instanceof Uint16Array ? UINT16 : UINT32,
        }),
        material: this.colour(colour),
      };
    });
    return this.meshes.push({ name, primitives }) - 1;
  }
}

/** A run of bytes as a file of this kind has it: how long it is, what it is, and its end filled up to a whole word. */
function chunkOf(kind: number, bytes: Uint8Array, fill: number): Uint8Array {
  const long = wordsOf(bytes.length) * WORD;
  const chunk = new Uint8Array(CHUNK_HEAD_BYTES + long).fill(fill, CHUNK_HEAD_BYTES);
  const head = new DataView(chunk.buffer);
  head.setUint32(0, long, true);
  head.setUint32(WORD, kind, true);
  chunk.set(bytes, CHUNK_HEAD_BYTES);
  return chunk;
}

/** JSON as bytes: a letter that is not a plain one is written by its number. */
const plainBytes = (json: string): Uint8Array =>
  Uint8Array.from(
    json.replace(/[^ -~]/g, (letter) => `\\u${letter.charCodeAt(0).toString(16).padStart(4, '0')}`),
    (letter) => letter.charCodeAt(0),
  );

const joined = (all: readonly Uint8Array[]): Uint8Array => {
  const whole = new Uint8Array(all.reduce((sum, { length }) => sum + length, 0));
  let at = 0;
  for (const each of all) {
    whole.set(each, at);
    at += each.length;
  }
  return whole;
};

export function programGlb(
  groups: readonly ProgramGroup[],
  { name, colours }: { readonly name: string; readonly colours: ProgramColours },
): Uint8Array {
  const made = new Meshes();
  const nodes: object[] = [];
  const nodeOf = (group: ProgramGroup): number => {
    const children = group.groups.filter((under) => partsIn([under]).length > 0).map(nodeOf);
    const mesh = group.parts.length === 0 ? {} : { mesh: made.add(group.name, group.parts) };
    const under = children.length === 0 ? {} : { children };
    return nodes.push({ name: group.name, ...mesh, ...under }) - 1;
  };
  const children = groups.map(nodeOf);
  const half = Math.SQRT1_2;
  const root = nodes.push({ name, rotation: [-half, 0, 0, half], children }) - 1;
  const json = {
    asset: { version: '2.0', generator: 'Raylinea' },
    ...{ scene: 0, scenes: [{ name, nodes: [root] }], nodes },
    ...{ meshes: made.meshes, accessors: made.accessors, bufferViews: made.views },
    materials: made.colours.map((colour) => materialOf(colour, colours[colour])),
    buffers: [{ byteLength: made.bytes }],
  };
  const told = chunkOf(JSON_CHUNK, plainBytes(JSON.stringify(json)), SPACE);
  const lists = made.lists.map((list) => {
    const whole = new Uint8Array(wordsOf(list.byteLength) * WORD);
    whole.set(new Uint8Array(list.buffer));
    return whole;
  });
  const body = chunkOf(BIN_CHUNK, joined(lists), 0);
  const head = new Uint8Array(HEAD_BYTES);
  const view = new DataView(head.buffer);
  view.setUint32(0, GLTF, true);
  view.setUint32(WORD, 2, true);
  view.setUint32(WORD * 2, HEAD_BYTES + told.length + body.length, true);
  return joined([head, told, body]);
}
