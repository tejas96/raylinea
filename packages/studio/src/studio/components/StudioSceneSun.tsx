'use client';
import type { ThemePalette } from '@raylinea/theme';
import type { SunSkyShown } from '../hooks/use-sun-sky';
import type { ClearGround } from './camera-limits';
import { StudioShadeCatcher } from './StudioShadeCatcher';
import { StudioSunDay, StudioSunNow, type useSunPath, useSunRound } from './StudioSunSky';

/**
 * The sun's part of the scene while the time strip is open: the day's path, ghosts and hour dots,
 * drawn once for the day; the sun's disc with its time, which alone moves with a play; and — where
 * no scan stands round the roofs — the model's shadows caught on the picture. In LiDAR the scan
 * catches them itself, with the neighbours' and the trees'.
 */
export function SceneSun({
  sunSky,
  path,
  free,
  clear,
  palette,
  scanShown,
}: {
  sunSky: SunSkyShown | null;
  path: ReturnType<typeof useSunPath>;
  free: { readonly top: number; readonly bottom: number };
  clear: ClearGround | null;
  palette: ThemePalette;
  scanShown: boolean;
}) {
  const { radiusM, place } = useSunRound(path, free, clear);
  if (sunSky === null) return null;
  const { sun } = sunSky.now;
  return (
    <>
      <StudioSunDay day={sunSky.day} pickDay={sunSky.pickDay} place={place} palette={palette} />
      {sun === null ? null : (
        <StudioSunNow
          sun={sun}
          time={sunSky.time}
          place={place}
          radiusM={radiusM}
          palette={palette}
        />
      )}
      {scanShown ? null : <StudioShadeCatcher clear={clear} />}
    </>
  );
}
