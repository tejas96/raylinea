import type { SceneLightView } from '@raylinea/data/react';
import type { StudioView } from '@raylinea/domain';
import type { ThemePalette } from '@raylinea/theme';
import { useMemo } from 'react';
import type { Color } from 'three';
import type { SunSkyShown } from '../hooks/use-sun-sky';
import { groundTintOf } from './ground-tint';
import { hourSkyLightOf, stageColourOf } from './StudioSkyDome';

/**
 * The scene's sky as a view draws it: whether a sky shows, the hour's sky and where its sun stands,
 * the stage's colour, the hour's tint on the ground's pictures and the sky's light colour.
 *
 * LiDAR's dark stage, in every mode: the scan reads against it, with the
 * steady sky's light and its pictures as taken. While the picture comes the stage is dark too, with
 * no sky, so the head's white marks read over it. The top view has the page's colour. Out of the top
 * view the calm sky stands over the ground, or the hour's sky with the sun shown (R17), and the far
 * ground fades into its horizon; only there does the hour reach the ground and the walls.
 */
export function useSceneSky(input: {
  palette: ThemePalette;
  view: StudioView;
  lidar: boolean;
  waiting: boolean;
  sunSky: SunSkyShown | null;
  light: SceneLightView;
}) {
  const { palette, view, lidar, waiting, sunSky, light } = input;
  const shown = view !== 'top' && !lidar && !waiting;
  const day = sunSky?.now.sky ?? null;
  const side = sunSky?.now.side ?? null;
  const stage = useMemo(
    () => stageColourOf(palette, lidar || waiting, view === 'top', day),
    [palette, lidar, waiting, view, day],
  );
  const hour = shown && sunSky !== null ? day : null;
  const groundTint: Color = useMemo(
    () => groundTintOf(light, palette, hour !== null),
    [light, palette, hour],
  );
  const skyLight: Color = useMemo(() => hourSkyLightOf(hour, palette), [hour, palette]);
  // A sun is seen to shine while the time strip is open, and always in LiDAR.
  const shines = sunSky !== null || lidar;
  return { shown, day, side, stage, groundTint, skyLight, shines };
}
