import type { ThemePalette } from '@raylinea/theme';
import {
  BackSide,
  BufferAttribute,
  Color,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Scene,
  SphereGeometry,
  type WebGLRenderer,
  type WebGLRenderTarget,
} from 'three';

/**
 * The calm sky over every view but the top: the scene's sky at the horizon, deeper
 * toward the zenith, both leaning to the page's colour so it sits in light and in dark. The far
 * ground fades into its horizon colour (the haze's), so ground and sky meet with no edge.
 */
const ZENITH_TO_LINE = 0.45;
/** The calm sky leans this far to the page's colour: enough to sit beside it, still a sky. */
const SKY_TO_PAGE = 0.15;
export function calmSkyOf(palette: ThemePalette): {
  readonly horizon: Color;
  readonly zenith: Color;
} {
  const page = new Color(palette.canvas);
  const horizon = new Color(palette['scene-sky']).lerp(page, SKY_TO_PAGE);
  const zenith = new Color(palette['scene-sky'])
    .lerp(new Color(palette['scene-line']), ZENITH_TO_LINE)
    .lerp(page, SKY_TO_PAGE);
  return { horizon, zenith };
}

/**
 * How strongly the sky shows on a model's own look: a soft fill and the sheen on its paint, under
 * the sky's light the whole scene already takes, so a model reads lit, never glowing.
 */
export const skyOnModels = 0.55;

const SKY_SEGMENTS = 32;
/** A colour's red, green and blue. */
const RGB = 3;
const SKY_RINGS = 16;
/** The sky's reflection is soft: a small map is enough, and cheap to make again. */
const SKY_NEAR = 0.1;
const SKY_FAR = 10;

/**
 * The sky that a tank, a tree and the like mirror: the calm sky over the horizon and the scene's ground below it, as a
 * soft reflection map.
 */
export function skyMapOf(gl: WebGLRenderer, palette: ThemePalette): WebGLRenderTarget {
  const { horizon, zenith } = calmSkyOf(palette);
  const ground = new Color(palette['scene-ground']);
  const shape = new SphereGeometry(1, SKY_SEGMENTS, SKY_RINGS);
  const points = shape.getAttribute('position');
  const colours = new Float32Array(points.count * RGB);
  const colour = new Color();
  for (let i = 0; i < points.count; i++) {
    const up = points.getY(i);
    if (up < 0) colour.copy(ground);
    else colour.copy(horizon).lerp(zenith, up);
    colour.toArray(colours, i * RGB);
  }
  shape.setAttribute('color', new BufferAttribute(colours, RGB));
  const paint = new MeshBasicMaterial({ vertexColors: true, side: BackSide });
  const scene = new Scene().add(new Mesh(shape, paint));
  const maker = new PMREMGenerator(gl);
  const made = maker.fromScene(scene, 0, SKY_NEAR, SKY_FAR);
  maker.dispose();
  shape.dispose();
  paint.dispose();
  return made;
}
