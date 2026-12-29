import type { PanelRowShown, PanelsSunDrawn, RoofSunDrawn } from '@raylinea/data/react';
import type { ThemePalette } from '@raylinea/theme';
import {
  BufferGeometry,
  Color,
  DataTexture,
  DoubleSide,
  Float32BufferAttribute,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  LinearFilter,
  type Matrix4,
  PlaneGeometry,
  RedFormat,
  ShaderMaterial,
  ShapeUtils,
  UnsignedByteType,
  Vector2,
} from 'three';
import { rampOf, SUN_KEY } from './lidar-scan-look';
import { panelMatricesOf } from './panel-meshes';
import { numbersPicture } from './panel-sun-look';

/** The meshes of the sun on the panels and on the roofs; `StudioPanelSun` draws them. */

const FLAT_M = 0.045;
/** Over the panel's own glass, and over the floor of a roof. */
const OVER_M = 0.012;
const ROOF_LIFT_M = 0.04;
const AXES = 3;
const CORNERS = 4;
const HALF = 0.5;
const BYTE = 255;

export interface PanelLit {
  readonly row: PanelRowShown;
  readonly cell: number;
  readonly share: number;
  /** The share's place on the sun's colours, 0 to 1. */
  readonly tone: number;
}

/** The sun of each panel: its share, and that as a place on the colours. */
type PanelsInSun = Pick<PanelsSunDrawn, 'shares' | 'tones'>;

export const litIn = (rows: readonly PanelRowShown[], drawn: PanelsInSun): readonly PanelLit[] =>
  rows.flatMap((row) => {
    const [shares, tones] = [drawn.shares?.get(row.id), drawn.tones?.get(row.id)];
    if (row.look !== 'real' || shares === undefined) return [];
    return row.model.panels.map(({ cell }) => ({
      ...{ row, cell, share: shares[cell] ?? 0, tone: tones?.[cell] ?? 0 },
    }));
  });

/** The panels' matrices in the order `litIn` gives them. */
export const facesOf = (rows: readonly PanelRowShown[], drawn: PanelsInSun, flat: boolean) =>
  panelMatricesOf(
    rows.filter((row) => row.look === 'real' && drawn.shares?.has(row.id) === true),
    -OVER_M,
    flat ? FLAT_M : null,
  );

/** A number stands upright on the screen at one size, in the middle of its panel; none where that is too narrow. */
const NUMBER_VERTEX = `
attribute vec3 aMiddle; attribute float aNumber; attribute float aWide; attribute float aDark;
uniform vec2 uScreen; uniform vec2 uSize; uniform vec2 uGrid; uniform float uLeast;
varying vec2 vAt; varying float vDark;
void main() {
  vec4 seen = modelViewMatrix * vec4(aMiddle, 1.0);
  vec4 at = projectionMatrix * seen;
  // Its depth is read half a metre nearer: the tilt of its own panel never cuts it.
  vec4 nearer = projectionMatrix * vec4(seen.xy, seen.z + 0.5, 1.0);
  at.z = nearer.z / nearer.w * at.w;
  float pxPerM = projectionMatrix[1][1] * uScreen.y * 0.5 / at.w;
  if (pxPerM * aWide < uLeast) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); return; }
  at.xy += position.xy * uSize / uScreen * 2.0 * at.w;
  vec2 cell = vec2(mod(aNumber, uGrid.x), floor(aNumber / uGrid.x));
  vAt = vec2((cell.x + uv.x) / uGrid.x, 1.0 - (cell.y + 1.0 - uv.y) / uGrid.y);
  vDark = aDark;
  gl_Position = at;
}`;
const NUMBER_FRAGMENT = `
uniform sampler2D uNumbers; uniform vec3 uInk; uniform vec3 uLight;
varying vec2 vAt; varying float vDark;
void main() {
  float ink = texture2D(uNumbers, vAt).a;
  if (ink < 0.05) discard;
  gl_FragColor = vec4(mix(uInk, uLight, vDark), ink);
  #include <colorspace_fragment>
}`;
/** A number on the screen, in CSS pixels, and the narrowest panel that holds one. */
const NUMBER_PX = { wide: 24, tall: 12, least: 20 } as const;
/** Under this share the colour is dark: its number is white. */
const DARK_UNDER = 0.8;
const PERCENT = 100;

export function numbersOf(lit: readonly PanelLit[], matrices: readonly Matrix4[]) {
  const made = new InstancedBufferGeometry();
  const quad = new PlaneGeometry(1, 1);
  made.setAttribute('position', quad.getAttribute('position'));
  made.setAttribute('uv', quad.getAttribute('uv'));
  made.setIndex(quad.getIndex());
  const middles = new Float32Array(lit.length * AXES);
  const [numbers, wides, darks] = [0, 1, 2].map(() => new Float32Array(lit.length)) as [
    Float32Array,
    Float32Array,
    Float32Array,
  ];
  lit.forEach(({ row, share }, i) => {
    const { elements } = matrices[i] as Matrix4;
    middles.set(elements.slice(CORNERS * AXES, CORNERS * AXES + AXES), i * AXES);
    numbers[i] = Math.round(share * PERCENT);
    wides[i] = Math.min(row.size.alongM, row.size.upM);
    darks[i] = share < DARK_UNDER ? 1 : 0;
  });
  made.setAttribute('aMiddle', new InstancedBufferAttribute(middles, AXES));
  made.setAttribute('aNumber', new InstancedBufferAttribute(numbers, 1));
  made.setAttribute('aWide', new InstancedBufferAttribute(wides, 1));
  made.setAttribute('aDark', new InstancedBufferAttribute(darks, 1));
  made.instanceCount = lit.length;
  return made;
}

/** The four sides of some panels, as one set of lines. */
export function sidesOf(matrices: readonly Matrix4[]): [number, number, number][] {
  return matrices.flatMap(({ elements: e }) => {
    const at = (a: number, b: number): [number, number, number] => [
      (e[12] ?? 0) + (e[0] ?? 0) * a + (e[8] ?? 0) * b,
      (e[13] ?? 0) + (e[1] ?? 0) * a + (e[9] ?? 0) * b,
      (e[14] ?? 0) + (e[2] ?? 0) * a + (e[10] ?? 0) * b,
    ];
    const corners = [at(-HALF, -HALF), at(HALF, -HALF), at(HALF, HALF), at(-HALF, HALF)];
    return corners.flatMap((corner, i) => [corner, corners[(i + 1) % CORNERS] ?? corner]);
  });
}

const ROOF_VERTEX = `
varying vec2 vAt;
void main() {
  vAt = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
const ROOF_FRAGMENT = `
uniform sampler2D uShares; uniform sampler2D uRamp; uniform float uFrom;
varying vec2 vAt;
void main() {
  float share = texture2D(uShares, vAt).r;
  float at = clamp((share - uFrom) / (1.0 - uFrom), 0.0, 1.0);
  gl_FragColor = vec4(texture2D(uRamp, vec2(at, 0.5)).rgb, 0.92);
  #include <colorspace_fragment>
}`;

/** The ground of one roof as a mesh, each corner with its place on the roof's grid. */
export function groundOf(roof: RoofSunDrawn, flat: boolean): BufferGeometry {
  const rings = roof.rings.map((ring) => ring.map(({ east, north }) => new Vector2(east, north)));
  const outers = rings.filter((ring) => !ShapeUtils.isClockWise(ring));
  const holes = rings.filter((ring) => ShapeUtils.isClockWise(ring));
  const ups = new Map<string, number>(
    roof.rings.flat().map((at) => [`${at.east}:${at.north}`, at.up]),
  );
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (const outer of outers) {
    const inside = holes.filter((hole) => hole.some((at) => ringHolds(outer, at)));
    const base = positions.length / AXES;
    for (const at of [outer, ...inside].flat()) {
      const up = flat ? 0 : (ups.get(`${at.x}:${at.y}`) ?? 0);
      positions.push(at.x, up + ROOF_LIFT_M, -at.y);
      uvs.push(
        ((at.x - roof.west) / roof.stepM + HALF) / roof.cols,
        ((at.y - roof.south) / roof.stepM + HALF) / roof.rows,
      );
    }
    for (const face of ShapeUtils.triangulateShape(outer, inside)) {
      indices.push(...face.map((i) => base + i));
    }
  }
  const made = new BufferGeometry();
  made.setAttribute('position', new Float32BufferAttribute(positions, AXES));
  made.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  made.setIndex(indices);
  return made;
}

/** Whether a ring goes round a place. */
function ringHolds(ring: readonly Vector2[], at: Vector2): boolean {
  return ring.reduce((holds, a, i) => {
    const b = ring[(i + 1) % ring.length] as Vector2;
    const crosses =
      a.y > at.y !== b.y > at.y && at.x < ((b.x - a.x) * (at.y - a.y)) / (b.y - a.y) + a.x;
    return crosses ? !holds : holds;
  }, false);
}

/** Each panel's number, drawn upright on a screen of this size. */
export function numbersMaterial(palette: ThemePalette): ShaderMaterial {
  const { texture, across, down } = numbersPicture(palette);
  return new ShaderMaterial({
    vertexShader: NUMBER_VERTEX,
    fragmentShader: NUMBER_FRAGMENT,
    uniforms: {
      uScreen: { value: new Vector2(1, 1) },
      uSize: { value: new Vector2(NUMBER_PX.wide, NUMBER_PX.tall) },
      uGrid: { value: new Vector2(across, down) },
      uLeast: { value: NUMBER_PX.least },
      uNumbers: { value: texture },
      uInk: { value: new Color(palette['scene-sun-ink']) },
      uLight: { value: new Color(palette['scene-mark']) },
    },
    transparent: true,
    depthWrite: false,
  });
}

/** A roof's own shares in the sun's colours, the dark end at `from`. */
export function roofSunMaterial(roof: RoofSunDrawn, palette: ThemePalette, from: number) {
  // Eight bits a share: every phone's chip blends between two of them, and not all blend floats.
  const bytes = Uint8Array.from(roof.shares, (share) => Math.round(share * BYTE));
  const shares = new DataTexture(bytes, roof.cols, roof.rows, RedFormat, UnsignedByteType);
  shares.magFilter = LinearFilter;
  shares.minFilter = LinearFilter;
  shares.needsUpdate = true;
  return new ShaderMaterial({
    vertexShader: ROOF_VERTEX,
    fragmentShader: ROOF_FRAGMENT,
    uniforms: {
      uShares: { value: shares },
      uRamp: { value: rampOf(SUN_KEY.map((name) => palette[name])) },
      uFrom: { value: from },
    },
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
  });
}

/** A material goes with the pictures it reads. */
export function materialGone(material: ShaderMaterial): void {
  for (const { value } of Object.values(material.uniforms)) {
    if (value?.isTexture === true) value.dispose();
  }
  material.dispose();
}
