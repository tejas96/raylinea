'use client';
import type { SkyPicturePiece } from '@raylinea/contracts';
import type { LidarCut, LidarMesh } from '@raylinea/data/react';
import type { GroundPoint, LidarLook, SiteLineUp } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { useThree } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  NearestFilter,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from 'three';
import type { StreetTexture } from '../hooks/use-street-texture';
import { cutOf } from './lidar-scan-cut';
import {
  floorMaterialOf,
  roofsOf,
  scanDepthOnlyOf,
  scanMaterialOf,
  scanShadowOf,
  scanUniformsOf,
} from './lidar-scan-look';

/** What LiDAR's scan shows. */
export interface LidarScanShown {
  readonly mesh: LidarMesh;
  /** The straight-down photo it wears; `null` until it is in. */
  readonly photo: SkyPicturePiece | null;
  /** Photo, Heights or Sunlight: Sunlight wears the Photo look with the year's sun on the roofs. */
  readonly look: LidarLook;
  /** Where the map is moved onto the picture: the scan moves with it. */
  readonly lineUp: SiteLineUp;
  /** Where the scan is pressed flat under the drawn roofs: the shade numbers' own cut. */
  readonly cut: readonly LidarCut[];
  /** The Heights key's low and high, metres above the ground. */
  readonly key: { readonly lowM: number; readonly highM: number };
  /** Sunlight on the street as it fills in (S2.6); `null` until its first band. */
  readonly street: StreetTexture | null;
  /** Sunlight's key: the roofs' low and full sun, as shares; `null` until every roof cell is in. */
  readonly sunKey: { readonly low: number; readonly high: number } | null;
  /** The site data's building outlines, on the scan's own ground: Sunlight colours inside them. */
  readonly outlines: readonly (readonly GroundPoint[])[];
}

const XYZ = 3;
const ONE = 1;
/** The dim photo lies this far under the model's ground, so the scan's own ground always covers it. */
const FLOOR_BELOW_M = 0.4;
/** After the stage's own backdrops (which draw with no depth test), before the twin. */
const FLOOR_ORDER = 0;
const TWIN_ORDER = 1;
/** First of all that is see-through: glass roofs and Sunlight on the drawn tops lie over it. */
const SCAN_ORDER = -1;

function geometryOf(mesh: LidarMesh): BufferGeometry {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(mesh.positions, XYZ));
  geometry.setAttribute('normal', new BufferAttribute(mesh.normals, XYZ));
  geometry.setIndex(new BufferAttribute(mesh.indices, ONE));
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

/** A cut's canvas as a texture read nearest: the heights it holds are never blended. */
function cutTextureOf(canvas: HTMLCanvasElement): CanvasTexture {
  const texture = new CanvasTexture(canvas);
  texture.minFilter = NearestFilter;
  texture.magFilter = NearestFilter;
  texture.generateMipmaps = false;
  return texture;
}

/** The photo's texture, loaded once for its image; `null` until it is drawn. */
function usePhoto(photo: SkyPicturePiece | null): Texture | null {
  const gl = useThree((three) => three.gl);
  const invalidate = useThree((three) => three.invalidate);
  const [texture, setTexture] = useState<Texture | null>(null);
  const image = photo?.image ?? null;
  useEffect(() => {
    if (image === null) return;
    let live = true;
    const loaded = new TextureLoader().load(image, () => {
      if (!live) return;
      setTexture(loaded);
      invalidate();
    });
    loaded.colorSpace = SRGBColorSpace;
    loaded.anisotropy = gl.capabilities.getMaxAnisotropy();
    return () => {
      live = false;
      loaded.dispose();
      setTexture(null);
    };
  }, [image, gl, invalidate]);
  return texture;
}

/**
 * LiDAR's scan in the studio's 3D view (the LiDAR board): Google's height map as one
 * lit mesh wearing the straight-down photo, a little see-through over the photo laid dim on the
 * ground, Heights in the key's colours, real shadows from the studio's own sun, on the dark stage,
 * and left out under the drawn roofs so the studio's own model stands clean among the scanned
 * neighbours. It moves with the map's line-up. Frames are drawn on demand: a change asks for one.
 */
export function StudioLidarScan({
  shown,
  palette,
  seeThrough,
  shadeCuts,
}: {
  shown: LidarScanShown;
  palette: ThemePalette;
  /** A little see-through over the dim photo; solid on a device that cannot keep up (L9). */
  seeThrough: boolean;
  /** Where the scan casts no shadow: each found thing a person turned to cast none. */
  shadeCuts: readonly LidarCut[];
}) {
  const invalidate = useThree((three) => three.invalidate);
  const uniforms = useMemo(() => scanUniformsOf(palette), [palette]);
  const material = useMemo(() => scanMaterialOf(uniforms), [uniforms]);
  const shadow = useMemo(() => scanShadowOf(uniforms), [uniforms]);
  const twin = useMemo(() => scanDepthOnlyOf(uniforms), [uniforms]);
  const floor = useMemo(() => floorMaterialOf(palette), [palette]);
  // Compare's scan side lifts the cut, so the scan stands whole under the drawn roofs' outlines.
  const cutOn = useMemo(() => ({ compareCut: uniforms.uCutOn }), [uniforms]);
  const geometry = useMemo(() => geometryOf(shown.mesh), [shown.mesh]);
  const cutCanvas = useMemo(() => document.createElement('canvas'), []);
  const cutTexture = useMemo(() => cutTextureOf(cutCanvas), [cutCanvas]);
  const shadeCanvas = useMemo(() => document.createElement('canvas'), []);
  const shadeTexture = useMemo(() => cutTextureOf(shadeCanvas), [shadeCanvas]);
  const roofsCanvas = useMemo(() => document.createElement('canvas'), []);
  const roofsTexture = useMemo(() => new CanvasTexture(roofsCanvas), [roofsCanvas]);
  const photo = usePhoto(shown.photo);
  useEffect(
    () => () => {
      geometry.dispose();
    },
    [geometry],
  );
  useEffect(
    () => () => {
      material.dispose();
      shadow.dispose();
      twin.dispose();
      floor.dispose();
      cutTexture.dispose();
      shadeTexture.dispose();
      roofsTexture.dispose();
      uniforms.uRamp.value.dispose();
      uniforms.uSunRamp.value.dispose();
    },
    [material, shadow, twin, floor, cutTexture, shadeTexture, roofsTexture, uniforms],
  );

  // The cut covers the scan's own ground, where the drawn roofs stand in the world.
  const box = geometry.boundingBox;
  const { lineUp, cut } = shown;
  const cutKey = JSON.stringify(cut);
  // biome-ignore lint/correctness/useExhaustiveDependencies: the cut is drawn again when an outline moves, by value
  useEffect(() => {
    if (box === null) return;
    const ground = {
      west: box.min.x + lineUp.east,
      east: box.max.x + lineUp.east,
      south: -box.max.z + lineUp.north,
      north: -box.min.z + lineUp.north,
    };
    cutOf(cut, ground, cutCanvas);
    cutTexture.needsUpdate = true;
    uniforms.uCut.value = cutTexture;
    uniforms.uCutBox.value.set(ground.west, ground.south, ground.east, ground.north);
    // On the same box: where a found thing turned to cast none stands, the scan casts no shadow.
    cutOf(shadeCuts, ground, shadeCanvas);
    shadeTexture.needsUpdate = true;
    uniforms.uShadeCut.value = shadeTexture;
    uniforms.uShadeCutOn.value = shadeCuts.length === 0 ? 0 : 1;
    invalidate();
  }, [
    box,
    cutKey,
    shadeCuts,
    shadeCanvas,
    shadeTexture,
    lineUp.east,
    lineUp.north,
    cutCanvas,
    cutTexture,
    uniforms,
    invalidate,
    palette,
  ]);

  // The buildings' outlines on the scan's own ground: they never move with the line-up, the scan
  // and they move together.
  const { outlines } = shown;
  useEffect(() => {
    if (box === null) return;
    const ground = { west: box.min.x, east: box.max.x, south: -box.max.z, north: -box.min.z };
    roofsOf(outlines, ground, roofsCanvas, palette['scene-mark']);
    roofsTexture.needsUpdate = true;
    uniforms.uRoofs.value = roofsTexture;
    uniforms.uRoofBox.value.set(ground.west, ground.south, ground.east, ground.north);
    invalidate();
  }, [box, outlines, roofsCanvas, roofsTexture, uniforms, invalidate, palette]);

  useEffect(() => {
    material.transparent = seeThrough;
    material.depthWrite = !seeThrough;
    material.needsUpdate = true;
    invalidate();
  }, [material, seeThrough, invalidate]);

  const { look, key, street, sunKey } = shown;
  const { lift } = lineUp;
  const piece = shown.photo;
  useEffect(() => {
    // Sunlight colours once its key is in, every roof cell with it: nothing moves while they come.
    uniforms.uSunOn.value = look === 'sunlight' && sunKey !== null ? 1 : 0;
    uniforms.uStreet.value = street?.texture ?? null;
    uniforms.uStreetOn.value = street === null ? 0 : 1;
    if (street !== null) uniforms.uStreetBox.value.copy(street.box);
    if (sunKey !== null) uniforms.uSunKey.value.set(sunKey.low, sunKey.high);
    invalidate();
  }, [uniforms, look, street, sunKey, invalidate]);
  useEffect(() => {
    uniforms.uLook.value = look === 'heights' ? 1 : 0;
    // The pad lies at the model's ground, wherever the person lifted the map.
    uniforms.uFloor.value = -lift;
    uniforms.uKey.value.set(key.lowM, key.highM);
    uniforms.uPhoto.value = photo;
    uniforms.uPhotoOn.value = photo === null ? 0 : 1;
    floor.map = photo;
    floor.needsUpdate = true;
    if (piece !== null)
      uniforms.uPhotoBox.value.set(piece.west, piece.south, piece.east, piece.north);
    invalidate();
  }, [uniforms, floor, look, key, photo, piece, lift, invalidate]);

  // The draw order (`lidar-scan-look.ts`): the dim photo floor, the depth-only twin, then the
  // see-through scan first of what is see-through. A tap meets a roof by the model's own maths, not
  // by what is drawn, and LiDAR draws no sun path to be picked behind the scan (L9).
  return (
    <group position={[lineUp.east, lineUp.lift, -lineUp.north]}>
      {!seeThrough || piece === null || photo === null ? null : (
        <mesh
          material={floor}
          position={[
            (piece.west + piece.east) / 2,
            -lift - FLOOR_BELOW_M,
            -(piece.south + piece.north) / 2,
          ]}
          rotation-x={-Math.PI / 2}
          renderOrder={FLOOR_ORDER}
        >
          <planeGeometry args={[piece.east - piece.west, piece.north - piece.south]} />
        </mesh>
      )}
      {seeThrough ? (
        <mesh geometry={geometry} material={twin} renderOrder={TWIN_ORDER} userData={cutOn} />
      ) : null}
      <mesh
        geometry={geometry}
        material={material}
        customDepthMaterial={shadow}
        castShadow
        receiveShadow
        renderOrder={SCAN_ORDER}
        userData={cutOn}
      />
    </group>
  );
}
