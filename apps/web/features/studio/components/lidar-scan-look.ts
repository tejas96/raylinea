import type { ThemePalette } from '@raylinea/theme';
import {
  CanvasTexture,
  Color,
  DoubleSide,
  MeshBasicMaterial,
  type MeshDepthMaterial,
  MeshStandardMaterial,
  RGBADepthPacking,
  SRGBColorSpace,
  type Texture,
  Vector2,
  Vector4,
} from 'three';
import { castDepthOf } from '../../../lib/scene/sun-shadow-filter';
import { CUT_AT } from './lidar-scan-cut';

/**
 * LiDAR's look on the scan (the LiDAR board, frames 1–3; I2, I3): one lit standard
 * material whose colour is worked in the shader, on the dark stage. The ground is the straight-down
 * photo, dim; all that stands up wears the photo — the tops as taken, the walls the same photo run
 * down them, darker toward the street — and is a little see-through, so the dim photo on the ground
 * shows through a wall. Heights is the same look in the key's colours; Sunlight colours the roofs
 * alone. Where a roof is drawn the scan is pressed flat to the model's ground, a pad the studio's own
 * model stands on: no scanned wall shows through the model's walls, and the pressed scan casts no
 * second shadow. Every colour is a theme token.
 *
 * The draw order, which the see-through rests on (L9): the dim photo floor first (opaque), then the
 * scan's depth-only twin (opaque), so only the scan's nearest skin is drawn and what stands behind
 * it fails the depth test; the model's own roofs (opaque); then the see-through scan first of all
 * that is see-through, so glass roofs and Sunlight on the drawn tops lie over it.
 */

/** The ramps are drawn on a strip this many pixels wide. */
const RAMP_PX = 256;
const RAMP_ROWS = 1;
const HEIGHT_KEY = [
  'scene-height-1',
  'scene-height-2',
  'scene-height-3',
  'scene-height-4',
  'scene-height-5',
] as const;
/** Sunlight's key, much shade to none (board G24). */
export const SUN_KEY = ['scene-sun-1', 'scene-sun-2', 'scene-sun-3', 'scene-sun-4'] as const;
/** The scan's roughness: matt plaster and concrete, as the studio's own walls. */
const ROUGHNESS = 0.92;

export function rampOf(colours: readonly string[]): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = RAMP_PX;
  canvas.height = RAMP_ROWS;
  const pen = canvas.getContext('2d');
  if (pen !== null) {
    const run = pen.createLinearGradient(0, 0, RAMP_PX, 0);
    for (const [i, colour] of colours.entries()) run.addColorStop(i / (colours.length - 1), colour);
    pen.fillStyle = run;
    pen.fillRect(0, 0, RAMP_PX, RAMP_ROWS);
  }
  const ramp = new CanvasTexture(canvas);
  ramp.colorSpace = SRGBColorSpace;
  return ramp;
}

/** The uniforms the scan's shaders share; the scene sets them, and the frame is drawn again. */
export interface ScanUniforms {
  readonly uLook: { value: number };
  readonly uSunOn: { value: number };
  readonly uPhoto: { value: Texture | null };
  readonly uPhotoOn: { value: number };
  /** The photo's box on the map's ground: west, south, east, north. */
  readonly uPhotoBox: { value: Vector4 };
  readonly uRamp: { value: Texture };
  /** The Heights key's low and high, in metres above the site's datum. */
  readonly uKey: { value: Vector2 };
  /** The dark stage: where the photo ends, the scan wears it. */
  readonly uStage: { value: Color };
  readonly uCut: { value: Texture | null };
  /** The cut's box on the ground: west, south, east, north. */
  readonly uCutBox: { value: Vector4 };
  /** The model's ground in the scan's own heights: the pad under the drawn roofs lies there. */
  readonly uFloor: { value: number };
  /** 1 the scan is pressed flat under the drawn roofs; 0 on Compare's scan side, the scan whole. */
  readonly uCutOn: { value: number };
  /**
   * Where the scan casts no shadow: under each found thing a person turned to cast none,
   * on the cut's box; `uShadeCutOn` 0 with none.
   */
  readonly uShadeCut: { value: Texture | null };
  readonly uShadeCutOn: { value: number };
  /** Sunlight on the street (S2.6): its shares, their box on the ground, the key's ramp and ends. */
  readonly uStreet: { value: Texture | null };
  readonly uStreetOn: { value: number };
  readonly uStreetBox: { value: Vector4 };
  readonly uSunRamp: { value: Texture };
  readonly uSunKey: { value: Vector2 };
  /** The site data's building outlines, white on the scan's own ground (L4): Sunlight's roofs. */
  readonly uRoofs: { value: Texture | null };
  /** The outlines' box on the scan's own ground: west, south, east, north. */
  readonly uRoofBox: { value: Vector4 };
}

export function scanUniformsOf(palette: ThemePalette): ScanUniforms {
  return {
    uLook: { value: 0 },
    uSunOn: { value: 0 },
    uPhoto: { value: null },
    uPhotoOn: { value: 0 },
    uPhotoBox: { value: new Vector4(-1, -1, 1, 1) },
    uRamp: { value: rampOf(HEIGHT_KEY.map((name) => palette[name])) },
    uKey: { value: new Vector2(0, 1) },
    uStage: { value: new Color(palette['scene-shade']) },
    uCut: { value: null },
    uCutBox: { value: new Vector4(-1, -1, 1, 1) },
    uFloor: { value: 0 },
    uCutOn: { value: 1 },
    uShadeCut: { value: null },
    uShadeCutOn: { value: 0 },
    uStreet: { value: null },
    uStreetOn: { value: 0 },
    uStreetBox: { value: new Vector4(-1, -1, 1, 1) },
    uSunRamp: { value: rampOf(SUN_KEY.map((name) => palette[name])) },
    uSunKey: { value: new Vector2(0, 1) },
    uRoofs: { value: null },
    uRoofBox: { value: new Vector4(-1, -1, 1, 1) },
  };
}

/** How much a point of the scan lies under a drawn roof: 1 there, 0 elsewhere. */
const PAD_OF = `${CUT_AT}
uniform sampler2D uCut; uniform float uCutOn;
float padOf(vec3 local) {
  return uCutOn * cutAt(uCut, local);
}`;
const PAD_HEIGHT = 'transformed.y = mix(transformed.y, min(transformed.y, uFloor), pad);';

/** The look's numbers: how dim the ground is, how see-through the walls and the tops. */
const GROUND_DIM = '0.42';
const WALL_LOW = '0.5';
const WALL_HIGH = '0.82';
const WALL_SEEN = '0.62';
const TOP_SEEN = '0.93';

const LOOK = `
vec2 photoAt = (vLocal.xz * vec2(1.0, -1.0) - uPhotoBox.xy) / (uPhotoBox.zw - uPhotoBox.xy);
vec3 photo = texture2D(uPhoto, photoAt).rgb;
float onPhoto = uPhotoOn * step(0.0, photoAt.x) * step(photoAt.x, 1.0) * step(0.0, photoAt.y) * step(photoAt.y, 1.0);
float up = clamp((vNormalW.y - 0.35) / 0.3, 0.0, 1.0);
float high = vLocal.y - uKey.x;
// What stands up from the street: over 1.2 m, fully by 2.6 m. The street itself is the ground.
float rise = smoothstep(1.2, 2.6, high);
vec3 pic = mix(uStage, photo, onPhoto);
// The ground: the photo, dim. What stands up: the photo on all of it, tops as taken, walls the same
// photo run down them, darker toward the street so a wall still reads as a wall. No plaster.
vec3 ground = pic * ${GROUND_DIM};
vec3 wallPic = pic * mix(${WALL_LOW}, ${WALL_HIGH}, clamp(high / 12.0, 0.0, 1.0));
vec3 built = mix(wallPic, pic, up);
vec3 base = mix(ground, built, rise);
float seen = mix(1.0, mix(${WALL_SEEN}, ${TOP_SEEN}, up), rise);
if (uLook == 1) {
  // Heights: the same look, what stands up in the key's colours over its photo.
  vec3 hc = texture2D(uRamp, vec2(clamp(high / max(0.1, uKey.y - uKey.x), 0.0, 1.0), 0.5)).rgb;
  base = mix(ground, mix(mix(wallPic, hc, 0.78), mix(pic, hc, 0.84), up), rise);
}
if (uSunOn > 0.5) {
  // Sunlight on roofs only (I1, L3, L4): a metre that faces the sky inside a building's outline wears
  // the key's colour for the share of the year's sun it keeps, smooth between metres; the ground,
  // the walls and the trees keep the photo, quieter. The share is read over the worked metres alone
  // (L30): the graphics chip blends a roof's edge with the unworked ground round it, so the red is
  // divided by how much of the blend was worked, and no roof gets a dark rim.
  vec2 streetAt = (vWorld.xz * vec2(1.0, -1.0) - uStreetBox.xy) / (uStreetBox.zw - uStreetBox.xy);
  vec4 street = texture2D(uStreet, streetAt);
  float inside = step(0.0, streetAt.x) * step(streetAt.x, 1.0) * step(0.0, streetAt.y) * step(streetAt.y, 1.0);
  float worked = uStreetOn * inside * smoothstep(0.05, 0.3, street.a);
  float share = street.r / max(street.a, 0.004);
  vec2 roofAt = (vLocal.xz * vec2(1.0, -1.0) - uRoofBox.xy) / (uRoofBox.zw - uRoofBox.xy);
  float onRoofBox = step(0.0, roofAt.x) * step(roofAt.x, 1.0) * step(0.0, roofAt.y) * step(roofAt.y, 1.0);
  float onRoof = onRoofBox * smoothstep(0.35, 0.65, texture2D(uRoofs, roofAt).r);
  float onKey = clamp((share - uSunKey.x) / max(0.01, uSunKey.y - uSunKey.x), 0.0, 1.0);
  vec3 sun = texture2D(uSunRamp, vec2(onKey, 0.5)).rgb;
  float roofTop = worked * up * rise * onRoof;
  base = mix(mix(ground, built * 0.78, rise), sun, roofTop * 0.94);
  seen = mix(seen, 1.0, roofTop);
}
diffuseColor.rgb = base;
diffuseColor.a = seen;`;

/**
 * The photo is the photo as taken (B5 in the ledger): what faces the sky glows with a
 * share of its own colour, so the sun and the sky light never darken it below the picture; the
 * walls keep the light, which gives the 3D its shape. Heights glows less, so its colours keep their
 * shading.
 */
const GLOW = `
#include <emissivemap_fragment>
if (uSunOn > 0.5) totalEmissiveRadiance += base * 0.55 * up * onPhoto;
else if (uLook == 0) totalEmissiveRadiance += base * 0.5 * up * onPhoto;
else totalEmissiveRadiance += base * 0.25 * up * onPhoto;`;

/**
 * The scan's material: `cut` leaves the scan out under the drawn roofs. It is a little see-through
 * and draws after its depth-only twin, so only its nearest skin shows.
 */
export function scanMaterialOf(uniforms: ScanUniforms): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    roughness: ROUGHNESS,
    metalness: 0,
    side: DoubleSide,
    transparent: true,
    depthWrite: false,
  });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>\nvarying vec3 vWorld;\nvarying vec3 vLocal;\nvarying vec3 vNormalW;${PAD_OF}`,
      )
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nfloat pad = padOf(position);\nobjectNormal = normalize(mix(objectNormal, vec3(0.0, 1.0, 0.0), pad));',
      )
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${PAD_HEIGHT}`)
      .replace(
        '#include <worldpos_vertex>',
        '#include <worldpos_vertex>\nvWorld = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvLocal = transformed;\nvNormalW = normalize(mat3(modelMatrix) * objectNormal);',
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWorld; varying vec3 vLocal; varying vec3 vNormalW;
uniform int uLook; uniform float uSunOn; uniform sampler2D uPhoto; uniform float uPhotoOn;
uniform vec4 uPhotoBox; uniform sampler2D uRamp; uniform vec2 uKey; uniform vec3 uStage;
uniform sampler2D uStreet; uniform float uStreetOn; uniform vec4 uStreetBox;
uniform sampler2D uSunRamp; uniform vec2 uSunKey;
uniform sampler2D uRoofs; uniform vec4 uRoofBox;`,
      )
      .replace('#include <map_fragment>', LOOK)
      .replace('#include <emissivemap_fragment>', GLOW);
  };
  material.customProgramCacheKey = () => 'lidar-scan';
  material.fog = false;
  return material;
}

/** Whether a point of the scan lies under a found thing turned to cast none: 1 there, 0 elsewhere. */
const SHADE_CUT_OF = `
uniform sampler2D uShadeCut; uniform float uShadeCutOn;
float shadeCutOf(vec3 local) {
  return uShadeCutOn * cutAt(uShadeCut, local);
}`;

/**
 * The shadow the scan casts, pressed flat where a roof is drawn, as the scan is, and where a found
 * thing is turned to cast none: the scan still shows it, its shadow is gone.
 */
export function scanShadowOf(uniforms: ScanUniforms): MeshDepthMaterial {
  const material = castDepthOf({ depthPacking: RGBADepthPacking, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uCut: uniforms.uCut,
      uCutBox: uniforms.uCutBox,
      uFloor: uniforms.uFloor,
      uCutOn: uniforms.uCutOn,
      uShadeCut: uniforms.uShadeCut,
      uShadeCutOn: uniforms.uShadeCutOn,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${PAD_OF}${SHADE_CUT_OF}`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nfloat pad = max(padOf(position), shadeCutOf(position));\n${PAD_HEIGHT}`,
      );
  };
  material.customProgramCacheKey = () => 'lidar-scan-shadow';
  return material;
}

/** The depth-only twin the see-through scan draws first, pressed flat under the roofs as it is. */
export function scanDepthOnlyOf(uniforms: ScanUniforms): MeshBasicMaterial {
  const material = new MeshBasicMaterial({ colorWrite: false, side: DoubleSide });
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      uCut: uniforms.uCut,
      uCutBox: uniforms.uCutBox,
      uFloor: uniforms.uFloor,
      uCutOn: uniforms.uCutOn,
    });
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>${PAD_OF}`)
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nfloat pad = padOf(position);\n${PAD_HEIGHT}`,
      );
  };
  material.customProgramCacheKey = () => 'lidar-scan-depth';
  return material;
}

/** How dim the photo laid on the ground is, seen through a wall of the scan. */
const FLOOR_DIM = 0.3;

/** The straight-down photo laid flat and dim on the ground under the scan: what a see-through wall shows. */
export function floorMaterialOf(palette: ThemePalette): MeshBasicMaterial {
  const material = new MeshBasicMaterial({
    color: new Color(palette['scene-mark']).multiplyScalar(FLOOR_DIM),
  });
  material.fog = false;
  return material;
}

const ROOFS_PX = 1024;

/**
 * The site data's building outlines, white on a canvas covering `box` (the scan's own ground, before
 * the map's line-up): Sunlight colours the scan inside them alone (L4). Drawn as the cut is drawn,
 * so the roofs' edges are as fine as the cut's, not the metre cells'.
 */
export function roofsOf(
  outlines: readonly (readonly { readonly east: number; readonly north: number }[])[],
  box: {
    readonly west: number;
    readonly south: number;
    readonly east: number;
    readonly north: number;
  },
  into: HTMLCanvasElement,
  ink: string,
): void {
  into.width = ROOFS_PX;
  into.height = ROOFS_PX;
  const pen = into.getContext('2d');
  if (pen === null) return;
  const x = (east: number) => ((east - box.west) / (box.east - box.west)) * ROOFS_PX;
  const y = (north: number) => ((box.north - north) / (box.north - box.south)) * ROOFS_PX;
  pen.clearRect(0, 0, ROOFS_PX, ROOFS_PX);
  pen.fillStyle = ink;
  for (const outline of outlines) {
    pen.beginPath();
    for (const [i, p] of outline.entries()) {
      if (i === 0) pen.moveTo(x(p.east), y(p.north));
      else pen.lineTo(x(p.east), y(p.north));
    }
    pen.closePath();
    pen.fill();
  }
}
