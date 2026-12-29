import type { House3dCast, House3dSurface } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import {
  Color,
  DoubleSide,
  type MeshDepthMaterial,
  MeshStandardMaterial,
  type Texture,
} from 'three';
import { castDepthOf } from './sun-shadow-filter';

/** How a shape is pushed out past its edges: a line of its shadow pass's shader, and what stands over it. */
export interface PushedOut {
  readonly by: string;
  readonly head?: string;
}

/** Panels that are each a unit box, which their own matrix sets to their size. */
export const eachBoxOut: PushedOut = {
  by: 'transformed.xz += sign( position.xz ) * hgPastM / vec2( length( instanceMatrix[ 0 ].xyz ), length( instanceMatrix[ 2 ].xyz ) );',
};

/**
 * The shadow pass of panels that stand close: a narrow gap between two is about a pixel of the shadow map, and left
 * open its line of light breaks into a row of dots. So each casts this far past its edges, and a row's shadow is whole.
 * One material while the gap is slid: only its number moves, never its shader.
 */
export function castPastDepthOf({ by, head = '' }: PushedOut): {
  readonly material: MeshDepthMaterial;
  readonly setPast: (pastM: number) => void;
} {
  const material = castDepthOf();
  const past = { value: 0 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.hgPastM = past;
    shader.vertexShader = `uniform float hgPastM;\n${head}`.concat(
      shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n\t${by}`),
    );
  };
  material.customProgramCacheKey = () => `panel-depth:${by}`;
  const setPast = (pastM: number) => {
    past.value = pastM;
    material.userData = { pastM } satisfies House3dCast;
  };
  return { material, setPast };
}

/** How much of the sun's and the sky's light a roof throws back up on a panel's back. */
const ROOF_GIVES_BACK = 0.25;

/**
 * The light on a panel's back: the hour's own, off the roof under it, added to the ground's light the
 * scene gives whatever looks down, which alone leaves the back near black.
 */
const BACK_LIGHT = `#if NUM_HEMI_LIGHTS > 0 && NUM_DIR_LIGHTS > 0
		if ( ! gl_FrontFacing ) {
			float sunUp = max( dot( directionalLights[ 0 ].direction, viewMatrix[ 1 ].xyz ), 0.0 );
			vec3 onRoof = hemisphereLights[ 0 ].skyColor + directionalLights[ 0 ].color * sunUp;
			totalEmissiveRadiance += hgBack * onRoof * ${ROOF_GIVES_BACK} * RECIPROCAL_PI;
		}
	#endif`;

/**
 * A panel's glass, and its back: one face drawn from both sides, light like a real panel's back sheet
 * where it is seen from behind or below, so the back costs no triangle of its own.
 */
export function backedGlassOf(map: Texture, palette: ThemePalette): MeshStandardMaterial {
  const material = new MeshStandardMaterial({
    map,
    roughness: 0.28,
    metalness: 0.25,
    side: DoubleSide,
  });
  material.name = 'panel' satisfies House3dSurface;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.hgBack = { value: new Color(palette['scene-panel-frame']) };
    shader.fragmentShader = 'uniform vec3 hgBack;\n'.concat(
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          '#include <map_fragment>\n\tif ( ! gl_FrontFacing ) diffuseColor.rgb = hgBack;',
        )
        .replace(
          '#include <emissivemap_fragment>',
          `#include <emissivemap_fragment>\n\t${BACK_LIGHT}`,
        ),
    );
  };
  material.customProgramCacheKey = () => 'panel-backed-glass';
  return material;
}
