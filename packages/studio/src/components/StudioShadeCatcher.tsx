'use client';
import { memo, useMemo } from 'react';
import type { WebGLProgramParametersWithUniforms } from 'three';
import type { ClearGround } from './camera-limits';
import { PictureShadeMaterial, SHADE_DRAWN, swapped } from './PictureShadeMaterial';

/** The catcher's reach each way from the pin, and its lift over the picture. */
const CATCHER_REACH_M = 120;
const CATCHER_LIFT_M = 0.04;
/** Past the picture's sharp ground its edge fades out: the shade on it fades out over this far. */
const EDGE_FADE_M = 12;
const glsl = (metres: number) => metres.toFixed(2);

const WORLD_VARYING = 'varying vec3 hgWorld;';
const WORLD_SET = 'hgWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;';

/** The shade on the picture fades out past its sharp ground, so none lies on the empty stage round it. */
function fadedAtEdge(clear: ClearGround) {
  return (shader: WebGLProgramParametersWithUniforms) => {
    const common = '#include <common>';
    const project = '#include <project_vertex>';
    shader.vertexShader = swapped(
      swapped(shader.vertexShader, common, `${common}\n${WORLD_VARYING}`),
      project,
      `${project}\n${WORLD_SET}`,
    );
    shader.fragmentShader = swapped(
      swapped(shader.fragmentShader, common, `${common}\n${WORLD_VARYING}`),
      SHADE_DRAWN,
      `${SHADE_DRAWN}
  vec2 hgEast = vec2( hgWorld.x, -hgWorld.z );
  vec2 hgPast = max( max( vec2( ${glsl(clear.west)}, ${glsl(clear.south)} ) - hgEast, hgEast - vec2( ${glsl(clear.east)}, ${glsl(clear.north)} ) ), vec2( 0.0 ) );
  gl_FragColor.a *= 1.0 - smoothstep( 0.0, ${glsl(EDGE_FADE_M)}, max( hgPast.x, hgPast.y ) );`,
    );
  };
}

/**
 * The model's shadows on the picture while the sun is shown in the 3D view: only what the person
 * sees casts — the drawn roofs and the things they added — so no shadow falls from a building the
 * screen does not show. The height map's neighbours and trees cast in LiDAR, where they stand; the
 * shade numbers count them in every view.
 */
export const StudioShadeCatcher = memo(function StudioShadeCatcher({
  clear,
}: {
  /** The picture's sharp ground: shade is drawn on the picture alone. `null` with no picture. */
  clear: ClearGround | null;
}) {
  const edge = clear === null ? 'none' : [clear.west, clear.south, clear.east, clear.north].join();
  const patch = useMemo(() => (clear === null ? undefined : fadedAtEdge(clear)), [clear]);
  return (
    <mesh rotation-x={-Math.PI / 2} position-y={CATCHER_LIFT_M} receiveShadow frustumCulled={false}>
      <planeGeometry args={[CATCHER_REACH_M * 2, CATCHER_REACH_M * 2]} />
      <PictureShadeMaterial
        key={edge}
        {...(patch === undefined
          ? {}
          : { onBeforeCompile: patch, customProgramCacheKey: () => `shade-catcher:${edge}` })}
      />
    </mesh>
  );
});
