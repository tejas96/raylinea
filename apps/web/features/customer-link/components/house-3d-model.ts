import { type House3dBytes, house3dCastRead, house3dFactsRead } from '@raylinea/data/react';
import {
  type GroundBox,
  HOUSE_3D_LOOK_NAMES,
  type House3dFacts,
  type House3dSurface,
  LOOK_FAMILIES,
} from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import {
  Box3,
  type BufferGeometry,
  DoubleSide,
  type Group,
  InstancedMesh,
  type Material,
  Mesh,
  type MeshDepthMaterial,
  MeshStandardMaterial,
  type Object3D,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { backedGlassOf, castPastDepthOf, eachBoxOut } from '../../../lib/scene/panel-glass';
import { type LookMaps, lookMapsOf } from '../../../lib/scene/roof-look-maps';
import { castDepthOf, thinCastDepthOf } from '../../../lib/scene/sun-shadow-filter';

/** The house of a proposal's 3D file, taken apart: what wears the picture of the ground, and all that has a paint of its own. */
export interface House3dModel {
  readonly facts: House3dFacts;
  /** The picture of the ground, which lies on it and on the roofs' tops that show it. */
  readonly picture: Texture;
  readonly ground: { readonly shape: BufferGeometry; readonly box: GroundBox };
  readonly tops: readonly BufferGeometry[];
  /** All the rest, each with its paint. */
  readonly house: Group;
  readonly looks: ReadonlyMap<string, LookMaps>;
}

/** The reader gives each mesh one paint: a shape of many is a mesh for each. */
const paintIn = (mesh: Mesh) => mesh.material as Material;
const wears = (mesh: Mesh, name: House3dSurface) => paintIn(mesh).name === name;
const isThing = (paint: Material): paint is MeshStandardMaterial =>
  paint instanceof MeshStandardMaterial && paint.name === ('thing' satisfies House3dSurface);

function meshesIn(scene: Object3D): readonly Mesh[] {
  const meshes: Mesh[] = [];
  scene.traverse((node) => {
    if (node instanceof Mesh) meshes.push(node);
  });
  return meshes;
}

async function sceneIn(file: Blob): Promise<Group> {
  const zipped = file.stream().pipeThrough(new DecompressionStream('gzip'));
  const read = await new GLTFLoader().parseAsync(await new Response(zipped).arrayBuffer(), '');
  read.scene.updateMatrixWorld();
  return read.scene;
}

async function pictureIn(file: Blob): Promise<Texture> {
  const address = URL.createObjectURL(file);
  try {
    const picture = await new TextureLoader().loadAsync(address);
    // A file's shapes lie on their pictures from the top down.
    picture.flipY = false;
    picture.colorSpace = SRGBColorSpace;
    return picture;
  } finally {
    URL.revokeObjectURL(address);
  }
}

/** The pictures of the roof looks this house wears: the platform's own, by the names in the file. One that does not load leaves its roof in the plain colour that the file has for it. */
async function looksOn(meshes: readonly Mesh[]): Promise<ReadonlyMap<string, LookMaps>> {
  const worn = new Set(meshes.map((mesh) => paintIn(mesh).name));
  const families = LOOK_FAMILIES.filter((family) => worn.has(HOUSE_3D_LOOK_NAMES[family]));
  const each = families.map(async (family) => {
    try {
      return [[HOUSE_3D_LOOK_NAMES[family], await lookMapsOf(family)] as const];
    } catch (error) {
      console.error(`The pictures of the roof look ${family} did not load`, error);
      return [];
    }
  });
  return new Map((await Promise.all(each)).flat());
}

/** The shape of a mesh, taken out of the file's scene as it stands there. */
function takenOut(mesh: Mesh): BufferGeometry {
  mesh.removeFromParent();
  return mesh.geometry.applyMatrix4(mesh.matrixWorld);
}

/** Reads both files; it throws for one that is not whole, for half a house is not shown. */
export async function house3dModelOf({ model, ground }: House3dBytes): Promise<House3dModel> {
  const [house, picture] = await Promise.all([sceneIn(model), pictureIn(ground)]);
  const facts = house3dFactsRead(house.children[0]?.userData);
  const meshes = meshesIn(house);
  const looks = await looksOn(meshes);
  const lies = meshes.find((mesh) => wears(mesh, 'ground'));
  if (lies === undefined) throw new Error('The house in 3D stands on no ground.');
  const { min, max } = new Box3().setFromObject(lies);
  return {
    facts,
    picture,
    ground: {
      shape: takenOut(lies),
      box: { west: min.x, east: max.x, south: -max.z, north: -min.z },
    },
    tops: meshes.filter((mesh) => wears(mesh, 'photo')).map(takenOut),
    house,
    looks,
  };
}

/** A shadow pass for each way that a surface throws its shade, made once. */
function castersOf() {
  const [plain, thin] = [castDepthOf(), thinCastDepthOf()];
  const past = new Map<number, MeshDepthMaterial>();
  return (mesh: Mesh, said: unknown) => {
    const cast = house3dCastRead(said);
    mesh.castShadow = cast.none !== true;
    if (cast.thin) return thin;
    if (cast.pastM === undefined || !(mesh instanceof InstancedMesh)) return plain;
    const known = past.get(cast.pastM);
    if (known !== undefined) return known;
    const { material, setPast } = castPastDepthOf(eachBoxOut);
    setPast(cast.pastM);
    past.set(cast.pastM, material);
    return material;
  };
}

interface Dress {
  readonly looks: House3dModel['looks'];
  readonly palette: ThemePalette;
  /** What a tank and a tree mirror a little of. */
  readonly sky: Texture;
}

/** The paint of a surface as the page draws it: by its name where it has one, else as the file has it. */
function paintOf(paint: Material, { looks, palette, sky }: Dress): Material {
  paint.shadowSide = DoubleSide;
  if (paint.name === ('shade' satisfies House3dSurface)) {
    paint.colorWrite = false;
    paint.depthWrite = false;
    return paint;
  }
  if (!(paint instanceof MeshStandardMaterial)) return paint;
  const maps = looks.get(paint.name);
  if (maps !== undefined) {
    Object.assign(paint, { map: maps.albedo, normalMap: maps.normal, roughnessMap: maps.rough });
  }
  if (isThing(paint)) paint.envMap = sky;
  if (paint.name !== ('panel' satisfies House3dSurface) || paint.map === null) return paint;
  const glass = backedGlassOf(paint.map, palette);
  glass.userData = paint.userData;
  return glass;
}

/** All that has a paint of its own is dressed and throws its shade. It gives the paints that mirror the sky. */
export function dress(
  { house, looks }: House3dModel,
  own: Omit<Dress, 'looks'>,
): readonly MeshStandardMaterial[] {
  const all = { ...own, looks };
  const casterOf = castersOf();
  const dressed = new Map<Material, Material>();
  const wornBy = (paint: Material) => {
    const worn = dressed.get(paint) ?? paintOf(paint, all);
    dressed.set(paint, worn);
    return worn;
  };
  for (const mesh of meshesIn(house)) {
    const paint = paintIn(mesh);
    mesh.customDepthMaterial = casterOf(mesh, paint.userData);
    mesh.receiveShadow = true;
    mesh.material = wornBy(paint);
  }
  return [...dressed.values()].filter(isThing);
}
