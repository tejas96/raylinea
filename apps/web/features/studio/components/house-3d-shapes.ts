import { house3dCastRead, type ObjectShown } from '@raylinea/data/react';
import {
  type GroundBox,
  HOUSE_3D_LOOK_NAMES,
  HOUSE_3D_SURFACES,
  type House3dCast,
  type House3dSurface,
  type ScanCasters,
} from '@raylinea/domain';
import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  type Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  PlaneGeometry,
  Vector3,
} from 'three';
import { thingMatrixOf } from './ObjectPartInstances';
import { modelGroupsOf, partsAt } from './object-models';
import { castersOf } from './StudioHouseSunShot';
import { sceneParts } from './scene-parts';

/**
 * The house that the scene draws, as shapes of their own for its customer's 3D: triangles and paint, with nothing of
 * the design behind them. What only the studio shows, marks and lines and glass that is offered, is left out.
 */

/** The paints of the studio that the customer's page dresses itself, and so knows by name. */
const LOOKS = new Set(Object.values(HOUSE_3D_LOOK_NAMES));
const DRESSED = new Set<string>([...HOUSE_3D_SURFACES, ...LOOKS]);

const FLAT = 2;
const PLACES = 16;

const surface = (name: House3dSurface) => {
  const paint = new MeshBasicMaterial();
  paint.name = name;
  return paint;
};

/** A paint for each use of it, made once: the same one again is the same one in the file. */
function paintsOf() {
  const made = new Map<string, Material>();
  return (material: Material, cast: House3dCast, name = material.name): Material => {
    const known = DRESSED.has(name) ? name : '';
    const key = [material.uuid, known, JSON.stringify(cast)].join('|');
    const before = made.get(key);
    if (before !== undefined) return before;
    const paint = material.clone();
    paint.name = known;
    paint.userData = cast;
    // The pictures of a roof look are the platform's own: the page has them by the look's name.
    if (LOOKS.has(known) && paint instanceof MeshStandardMaterial) {
      Object.assign(paint, { map: null, normalMap: null, roughnessMap: null });
    }
    made.set(key, paint);
    return paint;
  };
}

/** The same shape with only what its paint needs of it. */
function shapeOf(from: BufferGeometry, needs: readonly string[]): BufferGeometry {
  const shape = new BufferGeometry();
  for (const name of ['position', ...needs]) {
    const points = from.getAttribute(name);
    if (points !== undefined) shape.setAttribute(name, points);
  }
  shape.setIndex(from.index);
  for (const { start, count, materialIndex } of from.groups) {
    shape.addGroup(start, count, materialIndex);
  }
  return shape;
}

const paintsIn = ({ material }: Mesh): readonly Material[] => [material].flat();
/** A paint that lies on its shape by a picture, or by the pattern of a look. */
const isLaid = (paint: Material) =>
  LOOKS.has(paint.name) || (paint instanceof MeshStandardMaterial && paint.map !== null);

/** What these paints read of the shape they are on. */
const neededBy = (paints: readonly Material[]): readonly string[] => [
  'normal',
  ...(paints.some(isLaid) ? ['uv'] : []),
  ...(paints.some((paint) => paint.vertexColors) ? ['color'] : []),
];

/** Only a shape that stands many times throws its shade past its edges: there are gaps between them. */
function castOf(mesh: Mesh): House3dCast {
  if (!mesh.castShadow) return { none: true };
  const { pastM, ...cast } = house3dCastRead(mesh.customDepthMaterial?.userData ?? {});
  return pastM !== undefined && mesh instanceof InstancedMesh ? { ...cast, pastM } : cast;
}

/** A shape of the scene with paints of its own, where it stands. */
function copyOf(mesh: Mesh, paintOf: ReturnType<typeof paintsOf>): Mesh {
  const paints = paintsIn(mesh);
  const shape = shapeOf(mesh.geometry, neededBy(paints));
  const cast = castOf(mesh);
  const own = paints.map((paint) => paintOf(paint, cast));
  const paint = Array.isArray(mesh.material) ? own : (own[0] as Material);
  const copy =
    mesh instanceof InstancedMesh ? standing(shape, paint, mesh) : new Mesh(shape, paint);
  copy.applyMatrix4(mesh.matrixWorld);
  return copy;
}

/** As many of a shape as the scene has of it now. */
function standing(shape: BufferGeometry, paint: Material | Material[], of: InstancedMesh) {
  const copy = new InstancedMesh(shape, paint, of.count);
  copy.instanceMatrix.copyArray(of.instanceMatrix.array.slice(0, of.count * PLACES));
  return copy;
}

/** Where each corner of a shape lies on the picture of the ground. */
function onGround(shape: BufferGeometry, at: Object3D, ground: GroundBox): Float32BufferAttribute {
  const points = shape.getAttribute('position');
  const places = new Float32Array(points.count * FLAT);
  const point = new Vector3();
  for (let i = 0; i < points.count; i++) {
    point.fromBufferAttribute(points, i).applyMatrix4(at.matrixWorld);
    places[i * FLAT] = (point.x - ground.west) / (ground.east - ground.west);
    places[i * FLAT + 1] = (point.z + ground.north) / (ground.north - ground.south);
  }
  return new Float32BufferAttribute(places, FLAT);
}

/** A roof's top that wears the picture of the ground: the page lays its own picture of it there. */
function photoOf(mesh: Mesh, ground: GroundBox): Mesh {
  const shape = shapeOf(mesh.geometry, ['normal']);
  shape.setAttribute('uv', onGround(shape, mesh, ground));
  const copy = new Mesh(shape, surface('photo'));
  copy.applyMatrix4(mesh.matrixWorld);
  return copy;
}

/** The ground itself, as one flat square. */
function groundOf(ground: GroundBox): Mesh {
  const [wide, deep] = [ground.east - ground.west, ground.north - ground.south];
  const shape = new PlaneGeometry(wide, deep).rotateX(-Math.PI / 2);
  const paint = surface('ground');
  const mesh = new Mesh(shape, paint);
  mesh.position.set((ground.west + ground.east) / 2, 0, -(ground.south + ground.north) / 2);
  mesh.updateMatrixWorld();
  shape.setAttribute('uv', onGround(shape, mesh, ground));
  return mesh;
}

/** The meshes seen under a named group of the scene; none where it is hidden, or away. */
function seenIn(scene: Object3D, name: string): readonly Mesh[] {
  const group = scene.getObjectByName(name);
  const found: Mesh[] = [];
  group?.traverseVisible((node) => {
    if (!(node instanceof Mesh) || node.userData.small === true) return;
    const count = node instanceof InstancedMesh ? node.count : 1;
    if (count > 0 && (node.geometry.getAttribute('position')?.count ?? 0) > 0) found.push(node);
  });
  return found;
}

const isPaint = (material: Material) => material instanceof MeshStandardMaterial;
/** Built, and so seen by the customer: glass is what the studio offers, or looks through. */
const isSolid = (mesh: Mesh) =>
  paintsIn(mesh).every((paint) => isPaint(paint) && !paint.transparent);
const wearsPhoto = (mesh: Mesh) =>
  paintsIn(mesh).every((paint) => paint instanceof MeshBasicMaterial && paint.map !== null);

/** The things as their models in the middle detail: near enough for a phone, and at most about 3,000 triangles for most of them. */
async function modelsOf(
  things: readonly ObjectShown[],
  paintOf: ReturnType<typeof paintsOf>,
): Promise<readonly Mesh[]> {
  const middle = things.map((thing) =>
    thing.drawn === 'lod0' ? { ...thing, drawn: 'lod1' as const } : thing,
  );
  const each = await Promise.all(
    [...modelGroupsOf(middle)].map(async ([key, group]) => {
      const [file = '', look] = key.split('#');
      if (look === 'glass') return [];
      const cast: House3dCast = group.some(({ casts }) => casts) ? {} : { none: true };
      return (await partsAt(file)).map(({ geometry, material }) => {
        const [shape, paint] =
          look === 'shade'
            ? [shapeOf(geometry, []), surface('shade')]
            : [shapeOf(geometry, neededBy([material])), paintOf(material, cast, 'thing')];
        const mesh = new InstancedMesh(shape, paint, group.length);
        for (const [i, thing] of group.entries()) mesh.setMatrixAt(i, thingMatrixOf(thing));
        return mesh;
      });
    }),
  );
  return each.flat();
}

function shadeOf(scan: ScanCasters): Mesh {
  const casters = castersOf(scan);
  return standing(shapeOf(casters.geometry, []), surface('shade'), casters);
}

/**
 * All of it: the ground, the roofs, what stands on them and round them, and what only throws its shade. It throws where
 * the scene has no roof or no panel yet: a version keeps its 3D for good.
 */
export async function houseShapesOf(
  scene: Object3D,
  {
    things,
    scan,
    ground,
  }: {
    readonly things: readonly ObjectShown[];
    readonly scan: ScanCasters | null;
    readonly ground: GroundBox;
  },
): Promise<Group> {
  scene.updateMatrixWorld();
  const paintOf = paintsOf();
  // The scene is read in one go, before anything is waited for: it may be drawn anew in between.
  const roofs = seenIn(scene, sceneParts.roofs).flatMap((mesh) => {
    if (wearsPhoto(mesh)) return [photoOf(mesh, ground)];
    return paintsIn(mesh).every(isPaint) ? [copyOf(mesh, paintOf)] : [];
  });
  const panels = seenIn(scene, sceneParts.panels).filter(isSolid);
  if (roofs.length === 0 || panels.length === 0) {
    throw new Error('The scene has not drawn the roofs and the panels.');
  }
  const built = [...panels, ...seenIn(scene, 'plain-things').filter(isSolid)].map((mesh) =>
    copyOf(mesh, paintOf),
  );
  const shade = scan === null ? [] : [shadeOf(scan)];
  const models = await modelsOf(things, paintOf);
  return new Group().add(groundOf(ground), ...roofs, ...built, ...shade, ...models);
}
