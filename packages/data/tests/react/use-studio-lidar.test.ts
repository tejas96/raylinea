// @vitest-environment happy-dom

import { roofsOn, type StudioDocument } from '@raylinea/domain';
import { onlineManager } from '@tanstack/react-query';
import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { readSiteInPlace, type SiteReaders } from '../../src/react/site-readers';
import { box, opened, personsPlace, scanned, TRACED } from './lidar-origin';
import { stored } from './studio-document-origin';
import { origin, SANGLI, settle } from './studio-origin';

/**
 * LiDAR through the real client (LiDAR made simple): the button opens the 3D with the
 * scan, Photo first; a tap opens the studio's own roof sheet on the roof, which says where the scan
 * sees it; a drag or an arrow moves its building; Esc closes the sheet, a phone's rows, then LiDAR;
 * a reader sees the facts and changes nothing; no height data keeps the button off.
 */

describe('LiDAR in the 3D view', () => {
  it('the button opens the 3D with the scan, Photo first; a tap opens the roof’s sheet with where the scan sees it', async () => {
    personsPlace();
    const view = await opened();
    expect(view.result.current.focus(false).lidar).toBe('shown');
    act(() => view.result.current.lidar.moves.toggle(false));
    expect(view.result.current.view).toBe('3d');
    expect(view.result.current.lidar.view).toMatchObject({ on: true, look: 'photo', rows: false });
    expect(view.result.current.lidar.scan).toBe('coming');
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    expect(view.result.current.lidar.mesh?.indices.length).toBeGreaterThan(0);
    act(() => view.result.current.lidar.moves.tapRoof(0));
    expect(view.result.current.roofSheet?.roof).toBe(0);
    expect(view.result.current.lidar.picked).toEqual([0]);
    await waitFor(() => expect(view.result.current.lidar.sheet?.status?.kind).toBe('off'));
    const status = view.result.current.lidar.sheet?.status;
    expect(status?.kind === 'off' && status.shift?.east).toBeCloseTo(3, 1);
    expect(view.result.current.lidar.sheet?.moves).toBe('roof');
  });

  it('the sun chart is of the roof picked in LiDAR, not always the first (H6)', async () => {
    const second = {
      ...TRACED,
      id: '01a50000-0000-7000-8000-000000000912',
      corners: box(-14, 0, -4, 8),
    };
    // Both places the person's: no system save lands after the test.
    personsPlace(TRACED.id, second.id);
    const view = await opened(true, scanned(), readSiteInPlace, TRACED, [second]);
    expect(view.result.current.sunChartRoof).toBe(0);
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    act(() => view.result.current.lidar.moves.tapRoof(1));
    expect(view.result.current.lidar.picked).toEqual([1]);
    expect(view.result.current.sunChartRoof).toBe(1);
    // LiDAR off closes the roof's sheet with it; the shade stays that roof's (P1).
    act(() => view.result.current.lidar.moves.toggle(false));
    expect(view.result.current.roofSheet).toBeNull();
    expect(view.result.current.sunChartRoof).toBe(1);
  });

  it('Esc closes the roof’s sheet first, then (a phone) the rows, then turns LiDAR off; the top view turns it off too', async () => {
    const view = await opened();
    act(() => view.result.current.lidar.moves.toggle(true));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    act(() => view.result.current.lidar.moves.tapRoof(0));
    act(() => view.result.current.lidar.moves.rows(true));
    const back = () => {
      let taken = false;
      act(() => {
        taken = view.result.current.moves.back();
      });
      return taken;
    };
    expect(back()).toBe(true);
    expect(view.result.current.roofSheet).toBeNull();
    expect(view.result.current.lidar.view).toMatchObject({ on: true, rows: true });
    expect(back()).toBe(true);
    expect(view.result.current.lidar.view).toMatchObject({ on: true, rows: false });
    expect(back()).toBe(true);
    expect(view.result.current.lidar.view.on).toBe(false);
    act(() => view.result.current.lidar.moves.toggle(false));
    act(() => view.result.current.moves.see('top'));
    expect(view.result.current.lidar.view.on).toBe(false);
  });

  it('on a wide screen the time strip is always open in LiDAR, and closes with it (R3)', async () => {
    origin.site = { ...origin.site, pin: SANGLI.pin };
    personsPlace();
    const view = await opened();
    expect(view.result.current.sunBar.view).toBeNull();
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.sunBar.view).not.toBeNull());
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.sunBar.view).toBeNull());
  });

  it('on a phone LiDAR opens with the time strip closed: the Sun tool opens it, and × closes it (board frame 15)', async () => {
    origin.site = { ...origin.site, pin: SANGLI.pin };
    personsPlace();
    const view = await opened();
    act(() => view.result.current.lidar.moves.toggle(true));
    await settle();
    expect(view.result.current.lidar.view.on).toBe(true);
    expect(view.result.current.sunBar.view).toBeNull();
    act(() => view.result.current.moves.openSun());
    expect(view.result.current.sunBar.view).not.toBeNull();
    // The way back closes the strip the person opened; LiDAR stays on.
    act(() => void view.result.current.moves.back());
    expect(view.result.current.sunBar.view).toBeNull();
    expect(view.result.current.lidar.view.on).toBe(true);
  });

  it('a drag in LiDAR shows the building at its straight-down place, where LiDAR draws it (review #2)', async () => {
    stored.document = {
      ...stored.document,
      truePlaceBy: { [TRACED.id]: 'person' },
      shiftBy: { straight_down: { [TRACED.id]: { east: 2, north: 0 } } },
    };
    const view = await opened();
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    act(() => view.result.current.lidar.moves.tapRoof(0));
    act(() => view.result.current.lidar.moves.drag({ east: 1, north: 0 }, false));
    // The model's westmost point: traced at 0, 2 m east at its straight-down place, 1 m dragged.
    const easts = [...JSON.stringify(view.result.current.scene).matchAll(/"east":(-?[\d.]+)/g)].map(
      (found) => Number(found[1]),
    );
    expect(Math.min(...easts)).toBeCloseTo(3, 5);
  });

  it('a tap on open ground closes the roof’s sheet (Q-B64)', async () => {
    personsPlace();
    const view = await opened();
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    act(() => view.result.current.lidar.moves.tapRoof(0));
    expect(view.result.current.roofSheet).not.toBeNull();
    act(() =>
      view.result.current.lidar.moves.tapAt(
        () => null,
        () => null,
      ),
    );
    expect(view.result.current.roofSheet).toBeNull();
  });

  it('a drag shows the roof where it is held, and saves once when it ends', async () => {
    personsPlace();
    const view = await opened();
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    act(() => view.result.current.lidar.moves.tapRoof(0));
    act(() => view.result.current.lidar.moves.drag({ east: 0.7, north: 0 }, false));
    expect(view.result.current.lidar.hint).toEqual({ kind: 'moving', metres: 0.7 });
    expect(stored.saves).toHaveLength(0);
    act(() => view.result.current.lidar.moves.drag({ east: 1.4, north: 0 }, true));
    await waitFor(() => expect(stored.saves).toHaveLength(1));
    expect(view.result.current.lidar.foot).toEqual({ kind: 'moved', metres: 1.4 });
    // The straight-down place moved; the roof as traced on the sky picture stays (M3).
    const saved = stored.saves[0] as StudioDocument;
    expect(roofsOn(saved, 'straight_down')[0]?.corners[0]?.east).toBeCloseTo(1.4, 2);
    expect(saved.roofs[0]?.corners).toEqual(TRACED.corners);
    expect(saved.truePlaceBy?.[TRACED.id]).toBe('person');
  });

  it('the “Moved” note goes with any other change, and a refused move says nothing (C10, N1)', async () => {
    personsPlace();
    const view = await opened();
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    act(() => view.result.current.lidar.moves.tapRoof(0));
    act(() => view.result.current.lidar.moves.drag({ east: 1.4, north: 0 }, true));
    expect(view.result.current.lidar.foot).toEqual({ kind: 'moved', metres: 1.4 });
    act(() => view.result.current.moves.pickPicture('none'));
    expect(view.result.current.lidar.foot?.kind).not.toBe('moved');
    act(() => view.result.current.lidar.moves.drag({ east: 5000, north: 0 }, true));
    expect(view.result.current.lidar.foot?.kind).not.toBe('moved');
    await waitFor(() => expect(stored.saves).toHaveLength(2));
  });

  it('the “Moved” note stays while the map reads the moved roof’s height where it now stands', async () => {
    // On the scan's block, whose height the map gave it.
    const onBlock = { ...TRACED, corners: box(3, 2, 13, 10), height: null };
    const view = await opened(true, scanned(), readSiteInPlace, onBlock);
    await waitFor(() => expect(view.result.current.document?.roofs[0]?.height?.metres).toBe(9));
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    act(() => view.result.current.lidar.moves.tapRoof(0));
    // Off the block onto open ground: the map reads no building there.
    act(() => view.result.current.lidar.moves.drag({ east: -16, north: 0 }, true));
    const moved = view.result.current.document;
    await waitFor(() => expect(stored.saves).toHaveLength(1));
    // The map's read at the new place is written in by itself: the move stays the last change.
    await waitFor(() => expect(view.result.current.document).not.toBe(moved));
    expect(view.result.current.lidar.foot).toEqual({ kind: 'moved', metres: 16 });
  });

  it('the “Moved” note shows on a design with another picture opened, whose places are kept', async () => {
    stored.document = { ...stored.document, linesOf: 'straight_down', shiftBy: { sky: {} } };
    // The place is the person's: else the system's own place on the scan is saved by itself, and
    // lands before or with the move as the machine's speed has it — one save or two.
    personsPlace();
    const view = await opened();
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    act(() => view.result.current.lidar.moves.tapRoof(0));
    act(() => view.result.current.lidar.moves.drag({ east: 1.4, north: 0 }, true));
    expect(view.result.current.lidar.foot).toEqual({ kind: 'moved', metres: 1.4 });
    await waitFor(() => expect(stored.saves).toHaveLength(1));
    // No second save follows: the move is the only change.
    await settle();
    expect(stored.saves).toHaveLength(1);
  });

  it('a reader’s tap shows that one roof’s facts; a drag saves nothing', async () => {
    const view = await opened(false);
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.hint).toEqual({ kind: 'reader' }));
    act(() => view.result.current.lidar.moves.tapRoof(0));
    expect(view.result.current.lidar.sheet?.heightM).toBe(4);
    act(() => view.result.current.lidar.moves.drag({ east: 1, north: 0 }, true));
    await settle();
    expect(stored.saves).toHaveLength(0);
  });

  it('no height data at this place: LiDAR says so and shows no scan', async () => {
    const view = await opened(true, { ...scanned(), source: 'openstreetmap', areas: [] });
    expect(view.result.current.lidar.scan).toBe('none');
  });

  it('a drag that is cancelled moves nothing and saves nothing', async () => {
    personsPlace();
    const view = await opened();
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    act(() => view.result.current.lidar.moves.tapRoof(0));
    act(() => view.result.current.lidar.moves.drag({ east: 2, north: 0 }, false));
    act(() => view.result.current.lidar.moves.drag({ east: 0, north: 0 }, true));
    expect(view.result.current.lidar.hint).toBeNull();
    expect(view.result.current.document?.roofs[0]?.corners).toEqual(TRACED.corners);
    expect(stored.saves).toHaveLength(0);
  });

  it('a scan whose maths broke says so, and Try again asks again', async () => {
    let broken = true;
    const once: SiteReaders = {
      ...readSiteInPlace,
      scan: async (layers) => (broken ? null : readSiteInPlace.scan(layers)),
    };
    const view = await opened(true, scanned(), once);
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('failed'));
    broken = false;
    act(() => view.result.current.lidar.moves.retryScan());
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
  });

  it('a scan that breaks while the device is offline says offline, and asks again once it is back', async () => {
    let broken = true;
    const offline: SiteReaders = {
      ...readSiteInPlace,
      scan: async (layers) => (broken ? null : readSiteInPlace.scan(layers)),
    };
    const view = await opened(true, scanned(), offline);
    act(() => onlineManager.setOnline(false));
    try {
      act(() => view.result.current.lidar.moves.toggle(false));
      await waitFor(() => expect(view.result.current.lidar.scan).toBe('unreached'));
      broken = false;
      act(() => onlineManager.setOnline(true));
      await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    } finally {
      onlineManager.setOnline(true);
    }
  });

  it('the magnet pulls a drag that comes near the scan onto it', async () => {
    personsPlace();
    const view = await opened();
    act(() => view.result.current.lidar.moves.toggle(false));
    act(() => view.result.current.lidar.moves.tapRoof(0));
    await waitFor(() => expect(view.result.current.lidar.sheet?.status?.kind).toBe('off'));
    act(() => view.result.current.lidar.moves.drag({ east: 2.5, north: 1.6 }, false));
    expect(view.result.current.lidar.hint).toEqual({ kind: 'on_scan' });
    act(() => view.result.current.lidar.moves.drag({ east: 2.5, north: 1.6 }, true));
    await waitFor(() => expect(stored.saves).toHaveLength(1));
    const down = roofsOn(stored.saves[0] as StudioDocument, 'straight_down')[0]?.corners[0];
    expect(down?.east).toBeCloseTo(3, 1);
    expect(down?.north).toBeCloseTo(2, 1);
  });

  it('a press with no move, or a cancel, moves nothing even within the magnet’s reach', async () => {
    personsPlace();
    // Traced 50 cm and 40 cm off the scan's building: the magnet would pull it there on a drag.
    const near = { ...TRACED, corners: box(2.5, 1.6, 12.5, 9.6) };
    const view = await opened(true, scanned(), readSiteInPlace, near);
    act(() => view.result.current.lidar.moves.toggle(false));
    act(() => view.result.current.lidar.moves.tapRoof(0));
    await waitFor(() => expect(view.result.current.lidar.sheet?.status?.kind).toBe('off'));
    act(() => view.result.current.lidar.moves.drag({ east: 0, north: 0 }, true));
    await settle();
    expect(view.result.current.document?.roofs[0]?.corners).toEqual(near.corners);
    expect(stored.saves).toHaveLength(0);
  });
});
