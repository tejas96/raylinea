import { type SceneLightView, sceneLightViewOf } from '@raylinea/data/react';
import type { SunSkyShown } from '../hooks/use-sun-sky';
import type { MeasureInScene } from './measure-in-scene';

/** The sun the scene is lit by before the site's own is known, and while a proposal's pictures are taken: high, so nothing waits on it. */
const NOON_OVERHEAD = sceneLightViewOf({ azimuthDegrees: 180, elevationDegrees: 60 });

/** The scene's light, and what a tool lays over the house: nothing while a proposal's pictures are taken. */
export function sceneLaid(
  pictured: boolean,
  {
    light,
    ...tools
  }: {
    readonly light: SceneLightView | null;
    readonly measure: MeasureInScene | null;
    readonly sunSky: SunSkyShown | null;
  },
) {
  return pictured
    ? { light: NOON_OVERHEAD, measure: null, sunSky: null }
    : { light: light ?? NOON_OVERHEAD, ...tools };
}
