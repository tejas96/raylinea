'use client';
import type { ComponentProps } from 'react';
import type { WebGLProgramParametersWithUniforms } from 'three';

/** How dark a shadow falls on a picture, which holds its own light already. */
const STRENGTH = 0.55;

/**
 * The material that draws only the shade that falls on a picture — the site's picture under the
 * shade catcher, and a drawn roof's top that wears it: one darkness for both, so a shadow that
 * crosses from the ground onto a roof stays one shadow.
 */
export function PictureShadeMaterial(props: ComponentProps<'shadowMaterial'>) {
  return <shadowMaterial transparent opacity={STRENGTH} {...props} />;
}

/** The line of three.js's shadow material that draws the shade. */
export const SHADE_DRAWN = 'gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );';

/**
 * A piece of three.js's own shader text put in place of another. A new three.js may word it
 * otherwise: a piece not found stops here, never draws a scene with its shade quietly gone.
 */
export function swapped(text: string, find: string, put: string): string {
  if (!text.includes(find)) throw new Error(`picture shade: three.js no longer has "${find}"`);
  return text.replace(find, put);
}

/** A face that takes less than this share of the sun flat ground takes is turning into its own shade. */
const TURNED_SHARE = 0.25;
const NORMAL_VARYING = 'varying vec3 hgNormal;';

/**
 * A roof's slope turned away from the sun lies in its own shade, and one the sun only grazes is on
 * its way there. The shadow map cannot tell the two apart, and draws stripes; the slope itself can.
 * Measured against flat ground, so a flat roof stays as light as the ground round it.
 */
export function shadedTurnedAway(shader: WebGLProgramParametersWithUniforms): void {
  const common = '#include <common>';
  const normal = '#include <defaultnormal_vertex>';
  shader.vertexShader = swapped(
    swapped(shader.vertexShader, common, `${common}\n${NORMAL_VARYING}`),
    normal,
    `${normal}\nhgNormal = transformedNormal;`,
  );
  shader.fragmentShader = swapped(
    swapped(shader.fragmentShader, common, `${common}\n${NORMAL_VARYING}`),
    SHADE_DRAWN,
    `${SHADE_DRAWN}
  #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
    vec3 hgSun = directionalLights[ 0 ].direction;
    float hgTakes = dot( normalize( hgNormal ), hgSun ) / max( dot( viewMatrix[ 1 ].xyz, hgSun ), 0.01 );
    float hgTurned = 1.0 - smoothstep( 0.0, ${TURNED_SHARE}, hgTakes );
    gl_FragColor.a = max( gl_FragColor.a, opacity * hgTurned * directionalLightShadows[ 0 ].shadowIntensity );
  #endif`,
  );
}
