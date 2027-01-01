import type { GroundBox } from '@raylinea/domain';
import type { WebGLProgramParametersWithUniforms } from 'three';
import { swapped } from './PictureShadeMaterial';

/** How far past its box what lies there fades out, in metres. */
export const edgeFadeM = 12;
const glsl = (metres: number) => metres.toFixed(2);

const WORLD_VARYING = 'varying vec3 hgWorld;';
const WORLD_SET = 'hgWorld = ( modelMatrix * vec4( transformed, 1.0 ) ).xyz;';

/** What a material draws fades out past a box of the ground, so it has no hard end. `drawn` is its shader's line that draws it. */
export function fadedAtEdge({ west, south, east, north }: GroundBox, drawn: string) {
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
      drawn,
      `${drawn}
  vec2 hgEast = vec2( hgWorld.x, -hgWorld.z );
  vec2 hgPast = max( max( vec2( ${glsl(west)}, ${glsl(south)} ) - hgEast, hgEast - vec2( ${glsl(east)}, ${glsl(north)} ) ), vec2( 0.0 ) );
  gl_FragColor.a *= 1.0 - smoothstep( 0.0, ${glsl(edgeFadeM)}, max( hgPast.x, hgPast.y ) );`,
    );
  };
}

/** The name of such a shader: each box has its own. */
export const fadeKeyOf = ({ west, south, east, north }: GroundBox): string =>
  [west, south, east, north].join();
