// @vitest-environment happy-dom

import { IN_FORMATS } from '@raylinea/domain';
import { skylineAtBearing } from '@raylinea/domain/studio-kernel';
import { act, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { readSiteInPlace } from '../../src/react/site-readers';
import { useStudioScreen } from '../../src/react/use-studio-screen';
import { box, opened, personsPlace, scanned, TRACED } from './lidar-origin';
import { stored } from './studio-document-origin';
import { aDesign, DESIGNS_ROLE, designId, mountedOver, origin, SANGLI } from './studio-origin';

/** The studio opened on a design with one roof, at a placed site. */
async function openedWithARoof() {
  origin.designs = [aDesign(1)];
  origin.roles = [DESIGNS_ROLE];
  origin.site = { ...origin.site, pin: SANGLI.pin };
  stored.document = {
    ...stored.document,
    roofs: [
      {
        id: '01a50000-0000-7000-8000-000000000921',
        corners: [
          { east: 0, north: 0 },
          { east: 10, north: 0 },
          { east: 10, north: 8 },
          { east: 0, north: 8 },
        ],
        edges: ['traced', 'traced', 'traced', 'traced'],
        tracedOn: 'sky',
        height: { metres: 4, setBy: 'person' },
      },
    ],
  };
  const view = mountedOver(() => useStudioScreen(designId(1), IN_FORMATS));
  await waitFor(() => expect(view.result.current.document?.roofs).toHaveLength(1));
  return view;
}

/** The sun and its shade live in 3D: the top view never keeps the sun bar open. */
describe('the sun in the studio', () => {
  it('opens in the 3D view and closes when the view goes back to the top', async () => {
    const view = await openedWithARoof();
    act(() => view.result.current.moves.see('3d'));
    act(() => view.result.current.moves.openSun());
    expect(view.result.current.view).toBe('3d');
    expect(view.result.current.sunBar.view).not.toBeNull();
    act(() => view.result.current.moves.see('top'));
    expect(view.result.current.view).toBe('top');
    expect(view.result.current.sunBar.view).toBeNull();
  });

  it('closes when the pencil takes the view back to the top to draw', async () => {
    const view = await openedWithARoof();
    act(() => view.result.current.moves.see('3d'));
    act(() => view.result.current.moves.openSun());
    expect(view.result.current.sunBar.view).not.toBeNull();
    act(() => view.result.current.moves.draw());
    expect(view.result.current.view).toBe('top');
    expect(view.result.current.sunBar.view).toBeNull();
  });

  it('pauses the play when a roof’s sheet covers the bar, and does not start it again', async () => {
    const view = await openedWithARoof();
    act(() => view.result.current.moves.see('3d'));
    act(() => view.result.current.moves.openSun());
    act(() => view.result.current.moves.playSun(false));
    expect(view.result.current.sunBar.playing).toBe(true);
    act(() => view.result.current.moves.openRoof(0));
    await waitFor(() => expect(view.result.current.sunBar.playing).toBe(false));
    act(() => view.result.current.moves.back());
    expect(view.result.current.roofSheet).toBeNull();
    expect(view.result.current.sunBar.view).not.toBeNull();
    expect(view.result.current.sunBar.playing).toBe(false);
  });

  it('a drag on the handle pauses the play: the handle stays under the finger (B3, board frame 4)', async () => {
    const view = await openedWithARoof();
    act(() => view.result.current.moves.see('3d'));
    act(() => view.result.current.moves.openSun());
    act(() => view.result.current.moves.slideSun(0));
    act(() => view.result.current.moves.playSun(false));
    expect(view.result.current.sunBar.playing).toBe(true);
    act(() => view.result.current.moves.slideSun(60));
    expect(view.result.current.sunBar.playing).toBe(false);
    // It stays where the finger put it: no frame of the old play moves it on.
    await new Promise((resolve) => setTimeout(resolve, 120));
    expect(view.result.current.sunBar.view?.line?.minutes).toBe(60);
    // Play goes on from there.
    act(() => view.result.current.moves.playSun(false));
    await waitFor(() =>
      expect(view.result.current.sunBar.view?.line?.minutes ?? 0).toBeGreaterThan(60),
    );
  });

  it('a long gap between two frames — a tab away — moves the sun one short step, never to sunset (S2.4)', async () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (next: FrameRequestCallback) => frames.push(next));
    vi.stubGlobal('cancelAnimationFrame', () => undefined);
    try {
      const view = await openedWithARoof();
      act(() => view.result.current.moves.see('3d'));
      act(() => view.result.current.moves.openSun());
      act(() => view.result.current.moves.slideSun(0));
      act(() => view.result.current.moves.playSun(false));
      const step = (time: number) => act(() => frames.shift()?.(time));
      step(1_000);
      step(11_000);
      const minutes = view.result.current.sunBar.view?.line?.minutes ?? 0;
      expect(view.result.current.sunBar.playing).toBe(true);
      expect(minutes).toBeGreaterThan(0);
      expect(minutes).toBeLessThanOrEqual(3);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps the play and the bar while the chart stands above it', async () => {
    const view = await openedWithARoof();
    act(() => view.result.current.moves.see('3d'));
    act(() => view.result.current.moves.openSun());
    act(() => view.result.current.moves.playSun(false));
    act(() => view.result.current.moves.showSunChart(true));
    expect(view.result.current.sunBar.view).not.toBeNull();
    expect(view.result.current.sunBar.playing).toBe(true);
  });
});

/**
 * The sun chart's eye (roof step S1.2): over the roof as drawn at its Straight-down
 * place — where the map is lined up — not where it is drawn on the sky picture on screen.
 */
describe('the sun chart’s eye', () => {
  it('stands at the roof’s lined-up Straight-down place, not its on-screen one (C2)', async () => {
    origin.site = { ...origin.site, pin: SANGLI.pin };
    // On the sky picture the roof lies west of the scan's 9 m block; on Straight-down, east of it.
    stored.document = {
      ...stored.document,
      linesOf: 'sky',
      shiftBy: { straight_down: { [TRACED.id]: { east: 30, north: 0 } } },
    };
    const sky = {
      ...TRACED,
      corners: box(-14, 0, -4, 8),
      height: { metres: 2, setBy: 'person' as const },
    };
    const view = await opened(true, scanned(), readSiteInPlace, sky);
    act(() => view.result.current.moves.see('3d'));
    await waitFor(() => expect(view.result.current.site.sunChartOf(0)).not.toBeNull());
    const chart = view.result.current.site.sunChartOf(0);
    const west = skylineAtBearing(chart?.skyline ?? { stepDeg: 2, elevationsDeg: [] }, 270);
    const east = skylineAtBearing(chart?.skyline ?? { stepDeg: 2, elevationsDeg: [] }, 90);
    // West: the block, 40° high; east: only the roof's own parapet, under 15°.
    expect(west).toBeGreaterThan(30);
    expect(east).toBeLessThan(15);
  });
});

/** Sunlight's sky light (roof step S1.4): the place's own share from the site data. */
describe('the sky’s share of light in Sunlight', () => {
  /**
   * The roofs' Sunlight alone is read here, three times over: a small scan, and a small device,
   * which works no street — the kernel runs in place, and with coverage on a 60 m street beside
   * each roof takes longer than a wait may.
   */
  const ROOFS_ONLY = { ...readSiteInPlace, device: { cores: 4, memoryGb: null } };
  const SCAN_M = 32;
  const SUNLIGHT_MS = 4_000;

  /** The mean share of the roof's metres, with the site data's sky share `skyShare`. */
  async function meanShare(skyShare: number | undefined) {
    origin.site = { ...origin.site, pin: SANGLI.pin };
    const data = { ...scanned(0, SCAN_M), ...(skyShare === undefined ? {} : { skyShare }) };
    personsPlace();
    const view = await opened(true, data, ROOFS_ONLY, TRACED);
    act(() => view.result.current.lidar.moves.toggle(false));
    act(() => view.result.current.lidar.moves.look('sunlight'));
    await waitFor(() => expect(view.result.current.site.sunlight).not.toBeNull(), {
      timeout: SUNLIGHT_MS,
    });
    const cells = view.result.current.site.sunlight?.[TRACED.id]?.cells ?? [];
    expect(cells.length).toBeGreaterThan(0);
    return cells.reduce((sum, cell) => sum + cell.share, 0) / cells.length;
  }

  it(
    'reads the place’s share from the site data; absent, it assumes 20 % (H12)',
    async () => {
      const assumed = await meanShare(undefined);
      expect(await meanShare(0.2)).toBeCloseTo(assumed, 9);
      expect(Math.abs((await meanShare(0.6)) - assumed)).toBeGreaterThan(0.005);
    },
    3 * SUNLIGHT_MS + 3_000,
  );
});
