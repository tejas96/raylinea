import type { ObjectShown } from '@raylinea/data/react';
import type { GroundBox, House3dFacts, House3dFile, ScanCasters } from '@raylinea/domain';
import type { RootState } from '@react-three/fiber';
import { Mesh, type Object3D, OrthographicCamera } from 'three';
import { houseShapesOf } from './house-3d-shapes';
import { drawnAside, heldGraphics, jpegOf } from './house-shoot';

/** The ground round the house: this far past it, and never less than this each way from its middle. In metres. */
const ROUND_HOUSE_M = 30;
const HALF_LEAST_M = 45;
/** The picture of it: under a hand's width of ground in a point, for a house. */
const GROUND_PX = 1536;
/** The camera over the ground stands above all that lies on it. */
const EYE_UP_M = 100;
/** Larger, it is more than a customer's phone should be asked to load: a very big site has no 3D in its link. */
const LARGEST_BYTES = 2_000_000;

function groundRound({ middle, reachM }: Pick<House3dFacts, 'middle' | 'reachM'>): GroundBox {
  const half = Math.max(HALF_LEAST_M, reachM + ROUND_HOUSE_M);
  return {
    west: middle.east - half,
    east: middle.east + half,
    south: middle.north - half,
    north: middle.north + half,
  };
}

function isSeen(of: Object3D | undefined): of is Object3D {
  let seen = false;
  of?.traverseVisible((node) => {
    seen ||= node instanceof Mesh;
  });
  return seen;
}

/** The ground alone from straight above, with north up: its picture, with nothing on it. */
async function groundPictured(
  state: RootState,
  { west, east, south, north }: GroundBox,
): Promise<Uint8Array<ArrayBuffer>> {
  const ground = state.scene.getObjectByName('ground');
  if (!isSeen(ground)) throw new Error('No ground lies in the scene.');
  const half = (east - west) / 2;
  const eye = new OrthographicCamera(-half, half, half, -half, 1, 2 * EYE_UP_M);
  eye.position.set((west + east) / 2, EYE_UP_M, -(south + north) / 2);
  eye.rotation.set(-Math.PI / 2, 0, 0);
  eye.updateMatrixWorld();
  let made: ReturnType<typeof jpegOf> | null = null;
  drawnAside(state, () => {
    state.gl.setSize(GROUND_PX, GROUND_PX, false);
    state.gl.render(ground, eye);
    made = jpegOf(state.gl.domElement);
  });
  const bytes = await (made ?? Promise.reject(new Error('The ground was not drawn.')));
  heldGraphics(state);
  return bytes;
}

/** The shapes as one file, zipped. */
async function fileOf(shapes: Object3D): Promise<Uint8Array<ArrayBuffer>> {
  const { GLTFExporter } = await import('three/examples/jsm/exporters/GLTFExporter.js');
  const file = await new GLTFExporter().parseAsync(shapes, { binary: true });
  if (!(file instanceof ArrayBuffer)) throw new Error('The 3D is no file.');
  const zipped = new Blob([file]).stream().pipeThrough(new CompressionStream('gzip'));
  const bytes = new Uint8Array(await new Response(zipped).arrayBuffer());
  if (bytes.length > LARGEST_BYTES) {
    throw new Error(`The 3D is too large for a link: ${bytes.length} bytes.`);
  }
  return bytes;
}

/** The house of the scene in the two files that its customer's 3D is made of. */
export async function house3dFilesOf(
  state: RootState,
  facts: House3dFacts,
  of: { readonly things: readonly ObjectShown[]; readonly scan: ScanCasters | null },
): Promise<Record<House3dFile, Uint8Array<ArrayBuffer>>> {
  const box = groundRound(facts);
  const pictured = groundPictured(state, box);
  const written = houseShapesOf(state.scene, { ...of, ground: box }).then((shapes) => {
    shapes.userData = facts;
    return fileOf(shapes);
  });
  const [ground, model] = await Promise.all([pictured, written]);
  return { model, ground };
}
