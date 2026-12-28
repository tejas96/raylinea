import { type House3dCast, SCENE_DETAIL_LOOK } from '@raylinea/domain';
import { MeshDepthMaterial, type MeshDepthMaterialParameters, ShaderChunk } from 'three';

/**
 * The sun's soft shadow edge, read by hand (S2.3). three.js's own soft shadows (PCF)
 * test depth in the GPU's comparison sampler, which reads every point as shaded in the iOS web
 * view; its variance shadows blur depth, so a tree's leaves cast specks and a wider blur loses
 * the crown. The plain depth map reads right everywhere: this reads every map pixel this near the
 * point, the nearer the more it counts, and takes the share that is lit — a real model's real shadow
 * with a soft edge, on every device. Fewer pixels, or a few points spread at random, draw the edge
 * as teeth, as a comb or as a grain of dots.
 */
const REACH_PX = 3;

/** How far a caster is pushed off the sun, in map pixels of its own slope: more goes through a parapet. */
const CAST_PUSH_PX = 2;

/**
 * The shadow pass of what casts and takes shade itself — a wall, a roof's top, a panel, a thing, the
 * scan: its depth is pushed off the sun, so the soft read round a point never meets the
 * surface's own next pixels and draws stripes or steps on it. The push is the caster's, so every
 * shadow keeps its true place; pushing what takes the shade instead moves each edge toward the sun,
 * the more the lower the sun stands.
 */
export const castDepthOf = (own: MeshDepthMaterialParameters = {}): MeshDepthMaterial =>
  new MeshDepthMaterial({ polygonOffset: true, polygonOffsetFactor: CAST_PUSH_PX, ...own });

/** The coarsest shadow map the view draws, in pixels each way. */
const COARSEST_MAP_PX = Math.min(
  ...Object.values(SCENE_DETAIL_LOOK).map((look) => look.shadowMapPx),
);

/**
 * The shadow pass of a thin thing — a rail, a rope, a rod — which is thinner than a pixel of the map:
 * drawn as thin as it is, its shadow breaks into a row of dots. So it casts at least one pixel of the
 * coarsest map wide, two of the finest, however far the view stands: a faint line, and whole. Its
 * shape is one unit each way, set to its size by its own matrix.
 */
export function thinCastDepthOf(): MeshDepthMaterial {
  const material = new MeshDepthMaterial();
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
	vec3 hgSize = vec3( length( modelMatrix[ 0 ].xyz ), length( modelMatrix[ 1 ].xyz ), length( modelMatrix[ 2 ].xyz ) );
	float hgLeast = 2.0 / ( projectionMatrix[ 0 ][ 0 ] * ${COARSEST_MAP_PX}.0 );
	transformed *= max( vec3( 1.0 ), hgLeast / max( hgSize, vec3( 0.0001 ) ) );`,
    );
  };
  material.customProgramCacheKey = () => 'thin-cast-depth';
  material.userData = { thin: true } satisfies House3dCast;
  return material;
}

/** three.js's one hard read of the plain depth map, in its basic `getShadow`. */
const HARD_READ =
  /float depth = texture2D\( shadowMap, shadowCoord\.xy \)\.r;\s*#ifdef USE_REVERSED_DEPTH_BUFFER\s*shadow = step\( depth, shadowCoord\.z \);\s*#else\s*shadow = step\( shadowCoord\.z, depth \);\s*#endif/g;

/**
 * The share of a point that is lit. Each pixel's weight falls to nothing at the reach, and all of
 * them always add up to the same, so the edge is one even slope. It goes at the chunk's top: the
 * built three.js keeps no comment to place it by.
 */
const SOFT_READ = `#if defined( USE_SHADOWMAP ) && defined( SHADOWMAP_TYPE_BASIC )

		float hgLitAt( sampler2D shadowMap, vec2 shadowMapSize, vec2 uv, float z ) {

			vec2 at = uv * shadowMapSize - 0.5;
			vec2 first = floor( at ) - ${REACH_PX - 1}.0;
			float lit = 0.0;
			for ( int y = 0; y < ${REACH_PX * 2}; y ++ ) {
				for ( int x = 0; x < ${REACH_PX * 2}; x ++ ) {
					vec2 pixel = first + vec2( x, y );
					vec2 weight = 1.0 - abs( pixel - at ) / ${REACH_PX}.0;
					float depth = texture2D( shadowMap, ( pixel + 0.5 ) / shadowMapSize ).r;
					#ifdef USE_REVERSED_DEPTH_BUFFER
						lit += weight.x * weight.y * step( depth, z );
					#else
						lit += weight.x * weight.y * step( z, depth );
					#endif
				}
			}
			return lit / ${REACH_PX * REACH_PX}.0;

		}

#endif
`;

const READ_HERE = 'shadow = hgLitAt( shadowMap, shadowMapSize, shadowCoord.xy, shadowCoord.z );';

/**
 * Reads every sun shadow this way from now on: called once the scene's renderer is made, before
 * its first shader is built. A three.js whose basic read no longer looks like this stops here
 * rather than draw hard shadows unseen.
 */
export function softenSunShadows(): void {
  const chunk = ShaderChunk.shadowmap_pars_fragment;
  if (chunk.includes('hgLitAt')) return;
  if ((chunk.match(HARD_READ) ?? []).length !== 1) {
    throw new Error("sun-shadow-filter: three.js's basic shadow read has changed");
  }
  ShaderChunk.shadowmap_pars_fragment = SOFT_READ + chunk.replace(HARD_READ, READ_HERE);
}
