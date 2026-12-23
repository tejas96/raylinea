// @vitest-environment happy-dom

import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { readSiteInPlace } from '../../src/react/site-readers';
import { opened, personsPlace, scanned, TRACED } from './lidar-origin';
import { stored } from './studio-document-origin';
import { origin, SANGLI } from './studio-origin';

/**
 * A thing added by hand joins the one shade model (chunk 3) in the Objects step, and
 * only there: back in the Roof step the roof's sun is as it was (`stepShows`).
 */
/** The roofs' Sunlight alone, worked in place on a small scan (`use-studio-sun.test.ts`). */
const ROOFS_ONLY = { ...readSiteInPlace, device: { cores: 4, memoryGb: null } };
const SCAN_M = 32;
const SUNLIGHT_MS = 6_000;

type View = Awaited<ReturnType<typeof opened>>;

/** The mean share of the roof's metres, once Sunlight has worked them. */
function meanOf(view: View): number | null {
  const cells = view.result.current.site.sunlight?.[TRACED.id]?.cells ?? [];
  if (cells.length === 0) return null;
  return cells.reduce((sum, cell) => sum + cell.share, 0) / cells.length;
}

/** Sunlight on, its roof's mean share once it is in. */
async function sunlightOf(view: View): Promise<number> {
  act(() => view.result.current.lidar.moves.toggle(false));
  act(() => view.result.current.lidar.moves.look('sunlight'));
  await waitFor(() => expect(meanOf(view)).not.toBeNull(), { timeout: SUNLIGHT_MS });
  return meanOf(view) ?? 0;
}

describe('a thing added by hand and the sun', () => {
  it(
    'a tall block south of the roof shades it in the Objects step; the Roof step’s Sunlight stays as it was',
    async () => {
      origin.site = { ...origin.site, pin: SANGLI.pin };
      personsPlace();
      const view = await opened(true, scanned(0, SCAN_M), ROOFS_ONLY, TRACED);
      const before = await sunlightOf(view);
      const skyline = () => JSON.stringify(view.result.current.site.sunChartOf(0)?.skyline);
      const roofStep = skyline();
      // The Objects step closes LiDAR; a water tower 4 m south of the roof, on the ground.
      act(() => view.result.current.objects.moves.open());
      act(() => view.result.current.objects.moves.pickKind('water_tower'));
      act(() => {
        view.result.current.objects.moves.tapAt(() => ({ east: 5, north: -6 }));
      });
      await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(1));
      // In the Objects step the roof sees the tower on its skyline.
      expect(skyline()).not.toBe(roofStep);
      act(() => view.result.current.objects.moves.leave());
      // Back in the Roof step: the skyline and the Sunlight as they were, the tower kept unseen.
      expect(skyline()).toBe(roofStep);
      expect(await sunlightOf(view)).toBeCloseTo(before, 6);
      expect(stored.saves.at(-1)?.objects).toHaveLength(1);
    },
    4 * SUNLIGHT_MS,
  );
});
