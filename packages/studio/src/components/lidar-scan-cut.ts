import type { LidarCut } from '@raylinea/data/react';

/**
 * LiDAR's cuts as the scan's shaders read them: a canvas over the scan's ground,
 * and the GLSL that reads a point of the scan on it.
 */

/**
 * Whether a point of the scan is cut on a cut's map (`cutOf`): red full inside an outline; red half
 * within its reach, where the point stands no higher than the height green and blue hold, in
 * centimetres over the model's ground. A pixel the canvas barely covered cuts nothing: its colour
 * is not what was drawn. `uFloor` is the model's ground in the scan's heights.
 */
export const CUT_AT = `
uniform vec4 uCutBox; uniform float uFloor;
float cutAt(sampler2D map, vec3 local) {
  vec2 at = ((modelMatrix * vec4(local, 1.0)).xz * vec2(1.0, -1.0) - uCutBox.xy) / (uCutBox.zw - uCutBox.xy);
  float inside = step(0.0, at.x) * step(at.x, 1.0) * step(0.0, at.y) * step(at.y, 1.0);
  vec4 cut = texture2D(map, at);
  float keepUpToM = (cut.g * 65280.0 + cut.b * 255.0) / 100.0;
  float rim = step(0.25, cut.r) * step(local.y - uFloor, keepUpToM);
  return inside * step(0.5, cut.a) * max(step(0.75, cut.r), rim);
}`;

const CUT_PX = 1024;
/** A cut's height, in centimetres, as two bytes: as high as 655 m. */
const CM_PER_M = 100;
const BYTE = 256;
const CM_MAX = BYTE * BYTE - 1;
const RED_REACH = 128;
const RED_INSIDE = 255;

/**
 * The scan's cuts on a canvas covering `box`, as `CUT_AT` reads them: every reach first, the
 * lowest under, so where two meet the higher may cut; then every outline over them, which cuts
 * whatever stands there. `cuts` in metres east and north. Read it nearest, never blended.
 */
export function cutOf(
  cuts: readonly LidarCut[],
  box: {
    readonly west: number;
    readonly south: number;
    readonly east: number;
    readonly north: number;
  },
  into: HTMLCanvasElement,
): void {
  into.width = CUT_PX;
  into.height = CUT_PX;
  const pen = into.getContext('2d');
  if (pen === null) return;
  const x = (east: number) => ((east - box.west) / (box.east - box.west)) * CUT_PX;
  const y = (north: number) => ((box.north - north) / (box.north - box.south)) * CUT_PX;
  const colourOf = (red: number, keepUpToM: number) => {
    const cm = Math.min(CM_MAX, Math.max(0, Math.round(keepUpToM * CM_PER_M)));
    return `rgb(${red},${Math.floor(cm / BYTE)},${cm % BYTE})`;
  };
  const trace = (outline: LidarCut['outline']) => {
    pen.beginPath();
    for (const [i, p] of outline.entries()) {
      if (i === 0) pen.moveTo(x(p.east), y(p.north));
      else pen.lineTo(x(p.east), y(p.north));
    }
    pen.closePath();
  };
  pen.clearRect(0, 0, CUT_PX, CUT_PX);
  pen.lineJoin = 'round';
  const reach = (cut: LidarCut) => {
    pen.strokeStyle = colourOf(RED_REACH, cut.keepUpToM);
    pen.fillStyle = pen.strokeStyle;
    pen.lineWidth = ((2 * cut.reachM) / (box.east - box.west)) * CUT_PX;
    trace(cut.outline);
    pen.fill();
    pen.stroke();
  };
  const sorted = [...cuts].sort((a, b) => a.keepUpToM - b.keepUpToM);
  // A found crown's cut first, its buildings then taken back out of it; every other cut over it.
  const sparing = sorted.filter((cut) => cut.spares.length > 0);
  for (const cut of sparing) reach(cut);
  pen.globalCompositeOperation = 'destination-out';
  for (const outline of sparing.flatMap((cut) => cut.spares)) {
    trace(outline);
    pen.fill();
  }
  pen.globalCompositeOperation = 'source-over';
  for (const cut of sorted) if (cut.spares.length === 0) reach(cut);
  for (const cut of cuts) {
    if (!cut.allInside) continue;
    pen.fillStyle = colourOf(RED_INSIDE, cut.keepUpToM);
    trace(cut.outline);
    pen.fill();
  }
}
