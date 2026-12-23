// @vitest-environment happy-dom

import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { readSiteInPlace, type SiteReaders } from '../../src/react/site-readers';
import { box, opened, personsPlace, scanned, TRACED } from './lidar-origin';
import { stored } from './studio-document-origin';
import { settle } from './studio-origin';

/**
 * Roofs on their building's ground in LiDAR and a system roof following Scan
 * height while it is held (R6): on a site 2 m up, the scan's block tops at 11 m; a roof read 9 m
 * above its ground stands there with it.
 */
const ON_BLOCK = { ...TRACED, corners: box(3, 2, 13, 10), height: null };

describe('LiDAR stands each roof on its building’s ground', () => {
  it('a roof on a site 2 m up stands on that ground in LiDAR, its pin says its own height; in the plain 3D view and the top view, the flat picture’s datum', async () => {
    personsPlace();
    const view = await opened(true, scanned(2), readSiteInPlace, ON_BLOCK);
    await waitFor(() => expect(view.result.current.document?.roofs[0]?.height?.metres).toBe(9));
    const topOf = () => view.result.current.scene.levels[0]?.topM ?? 0;
    expect(topOf()).toBeCloseTo(9, 5);
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(topOf()).toBeCloseTo(11, 5));
    expect(view.result.current.lidar.pins[0]?.groundM).toBeCloseTo(2, 5);
    act(() => view.result.current.lidar.moves.toggle(false));
    expect(view.result.current.view).toBe('3d');
    // LiDAR off: the scan is LiDAR's alone, so the plain 3D view is the flat picture's again.
    await waitFor(() => expect(topOf()).toBeCloseTo(9, 5));
    act(() => view.result.current.moves.see('top'));
    expect(topOf()).toBeCloseTo(9, 5);
  });

  it('Scan height held: a roof at the system’s height rises with the scan; a person’s stays (R6)', async () => {
    personsPlace();
    const view = await opened(true, scanned(), readSiteInPlace, ON_BLOCK);
    await waitFor(() =>
      expect(view.result.current.document?.roofs[0]?.height?.setBy).toBe('system'),
    );
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    const topOf = () => view.result.current.scene.levels[0]?.topM ?? 0;
    const was = topOf();
    act(() => view.result.current.lidar.moves.liftMap(0.8, false));
    expect(topOf() - was).toBeCloseTo(0.8, 5);
    // Let go: the height is read again from the scan where it now lies — the same top.
    act(() => view.result.current.lidar.moves.liftMap(0.8, true));
    await waitFor(() =>
      expect(view.result.current.document?.roofs[0]?.height?.metres).toBeCloseTo(9.8, 5),
    );
    expect(topOf() - was).toBeCloseTo(0.8, 5);
  });

  it('let go: until the scan’s heights for the new lift come, a roof at the system’s height stays risen (R6)', async () => {
    let open = () => {};
    const gate = new Promise<void>((done) => {
      open = done;
    });
    // The roofs read at a lifted map wait for the gate: the read is slow, as a worker's can be.
    const readers: SiteReaders = {
      ...readSiteInPlace,
      roofs: async (input) => {
        if ((input.lineUp?.lift ?? 0) !== 0) await gate;
        return readSiteInPlace.roofs(input);
      },
    };
    personsPlace();
    const view = await opened(true, scanned(), readers, ON_BLOCK);
    await waitFor(() =>
      expect(view.result.current.document?.roofs[0]?.height?.setBy).toBe('system'),
    );
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    const topOf = () => view.result.current.scene.levels[0]?.topM ?? 0;
    const was = topOf();
    act(() => view.result.current.lidar.moves.liftMap(0.8, false));
    act(() => view.result.current.lidar.moves.liftMap(0.8, true));
    await settle();
    // Not read yet: the stored height is the old one, and the roof still stands with the scan.
    expect(view.result.current.document?.roofs[0]?.height?.metres).toBeCloseTo(9, 5);
    expect(topOf() - was).toBeCloseTo(0.8, 5);
    act(() => open());
    await waitFor(() =>
      expect(view.result.current.document?.roofs[0]?.height?.metres).toBeCloseTo(9.8, 5),
    );
    expect(topOf() - was).toBeCloseTo(0.8, 5);
  });

  it('in LiDAR the design drawn — what the scan is cut under — stands at the straight-down places once the scan lands (H7, L12)', async () => {
    stored.document = {
      ...stored.document,
      truePlaceBy: { [TRACED.id]: 'person' },
      shiftBy: { straight_down: { [TRACED.id]: { east: 2, north: 0 } } },
    };
    const view = await opened();
    const westOf = () => view.result.current.shown?.roofs[0]?.corners[0]?.east;
    expect(westOf()).toBeCloseTo(0, 5);
    act(() => view.result.current.lidar.moves.toggle(false));
    // While the scan is on its way the 3D view stays as it was: the picture's places.
    expect(view.result.current.lidar.scan).toBe('coming');
    expect(westOf()).toBeCloseTo(0, 5);
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    expect(westOf()).toBeCloseTo(2, 5);
  });
});

/**
 * The scan lives in LiDAR alone (the owner's audit, C1): the plain 3D view shows the
 * drawn roofs on the picture, at the picture's places, and builds no scan — one thing in one
 * place, and a phone pays for the scan only where a person opens it.
 */
describe('the plain 3D view keeps the picture', () => {
  const lined = () => {
    stored.document = {
      ...stored.document,
      truePlaceBy: { [TRACED.id]: 'person' },
      shiftBy: { straight_down: { [TRACED.id]: { east: 2, north: 0 } } },
    };
  };

  it('3D with a scan: no scan is built and the roofs stay at the picture’s places; LiDAR builds it and stands them at their true places', async () => {
    lined();
    const view = await opened();
    const westOf = () => view.result.current.shown?.roofs[0]?.corners[0]?.east;
    act(() => view.result.current.moves.see('3d'));
    expect(view.result.current.lidar.view.on).toBe(false);
    expect(westOf()).toBeCloseTo(0, 5);
    // Long enough for a scan to have been built, had the 3D view asked for one.
    await new Promise((done) => setTimeout(done, 300));
    expect(view.result.current.lidar.mesh).toBeNull();
    expect(westOf()).toBeCloseTo(0, 5);
    expect(view.result.current.fit?.west).toBeCloseTo(0, 5);
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.mesh).not.toBeNull(), { timeout: 5_000 });
    expect(westOf()).toBeCloseTo(2, 5);
    expect(view.result.current.fit?.west).toBeCloseTo(2, 5);
  });

  it('3D with no scan: at the picture’s places, no scan built', async () => {
    lined();
    const view = await opened(true, null);
    act(() => view.result.current.moves.see('3d'));
    expect(view.result.current.shown?.roofs[0]?.corners[0]?.east).toBeCloseTo(0, 5);
    expect(view.result.current.lidar.mesh).toBeNull();
  });
});
