// @vitest-environment happy-dom

import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { onSky, photoAt, road } from './road-view-origin';
import { stored } from './studio-document-origin';

/**
 * The road view before a roof is drawn: a person may look at the house first,
 * so the photos are found round the site's pin until a roof stands.
 */

describe('before a roof is drawn: the house is looked at first, round the site’s pin', () => {
  const nowhere = { latitude: 0, longitude: 0 };

  it('opens by its tool, and asks the provider out from the pin, 10 m to 70 m', async () => {
    const view = await onSky(true, true);
    expect(view.result.current.focus(false).road).toBe('shown');
    act(() => road(view).moves.toggle());
    expect(road(view).view.open).toBe('beside');
    const asks = road(view).asks;
    expect(asks).toHaveLength(16);
    const north = road(view).toGround(asks?.[0] ?? nowhere);
    expect(north.east).toBeCloseTo(0, 3);
    expect(north.north).toBeCloseTo(10, 3);
  });

  it('picks each side’s photo round the pin, and looks level at the pin', async () => {
    const view = await onSky(true, true);
    act(() => road(view).moves.toggle());
    act(() =>
      road(view).moves.found([photoAt(view, 'north', 0, 30), photoAt(view, 'west', -25, 2)]),
    );
    const { photos } = road(view).view;
    expect(photos.kind === 'found' ? photos.sides.north?.id : null).toBe('north');
    expect(photos.kind === 'found' ? photos.sides.west?.id : null).toBe('west');
    expect(road(view).photo?.id).toBe('west');
    act(() => road(view).moves.side('north'));
    expect(road(view).aim).toEqual({ headingDeg: 180, pitchDeg: 0 });
  });

  it('draws nothing on the photo and lines nothing up; the note says nothing of it', async () => {
    const view = await onSky(true, true);
    act(() => road(view).moves.toggle());
    act(() => road(view).moves.found([photoAt(view, 'north', 0, 30)]));
    act(() => road(view).moves.big());
    expect(road(view).note).toBeNull();
    expect(road(view).editor).toBe(false);
    const look = { headingDeg: 180, pitchDeg: 0, zoom: 1, width: 1200, height: 800 };
    expect(road(view).draw.edges(look, { fromSides: 24, apart: 44 }, true).lines).toEqual([]);
    const before = stored.saves.length;
    act(() => road(view).moves.lineUp());
    expect(road(view).view.lining).toBe(false);
    act(() => road(view).moves.nudge(1, 0, 0));
    expect(stored.saves).toHaveLength(before);
  });

  it('turns to the roofs once one is drawn, and back to the pin when the last goes', async () => {
    const view = await onSky();
    act(() => road(view).moves.toggle());
    act(() => view.result.current.moves.deleteRoofAt(0));
    await waitFor(() => expect(view.result.current.document?.roofs).toHaveLength(0));
    expect(road(view).view.open).toBe('beside');
    expect(road(view).toGround(road(view).asks?.[0] ?? nowhere).north).toBeCloseTo(10, 3);
    act(() => view.result.current.moves.undo());
    await waitFor(() => expect(view.result.current.document?.roofs).toHaveLength(1));
    expect(road(view).view.open).toBe('beside');
    // The roof's north wall is 8 m north of the pin.
    expect(road(view).toGround(road(view).asks?.[0] ?? nowhere).north).toBeCloseTo(18, 3);
  });

  /** The roof deleted with the road view open: the house is the pin until Undo brings it back. */
  async function roofGone() {
    const view = await onSky();
    act(() => road(view).moves.toggle());
    act(() => view.result.current.moves.deleteRoofAt(0));
    await waitFor(() => expect(view.result.current.document?.roofs).toHaveLength(0));
    // North of the pin, and one that stands where the roof (0–10 m east, 0–8 m north) will be.
    act(() =>
      road(view).moves.found([photoAt(view, 'north', 0, 30), photoAt(view, 'on-roof', 5, 4)]),
    );
    act(() => road(view).moves.side('north'));
    return view;
  }
  const sideOf = (view: Awaited<ReturnType<typeof onSky>>, side: 'north' | 'east') => {
    const { photos } = road(view).view;
    return photos.kind === 'found' ? (photos.sides[side]?.id ?? null) : photos.kind;
  };
  const roofBack = async (view: Awaited<ReturnType<typeof onSky>>) => {
    act(() => view.result.current.moves.undo());
    await waitFor(() => expect(view.result.current.document?.roofs).toHaveLength(1));
  };

  it('sorts the photos found again round the roof once it stands, keeping the side picked', async () => {
    const view = await roofGone();
    // Round the pin, a photo where the roof will stand is the east side's.
    expect(sideOf(view, 'east')).toBe('on-roof');
    await roofBack(view);
    // On the roof it shows no wall: it is no side's. No new search: the photos stay found.
    await waitFor(() => expect(sideOf(view, 'east')).toBeNull());
    expect(sideOf(view, 'north')).toBe('north');
    expect(road(view).view.side).toBe('north');
  });

  it('sorts them again on opening, when the roof came back while it was closed', async () => {
    const view = await roofGone();
    act(() => road(view).moves.toggle());
    await roofBack(view);
    act(() => road(view).moves.toggle());
    await waitFor(() => expect(sideOf(view, 'east')).toBeNull());
    expect(sideOf(view, 'north')).toBe('north');
  });

  it('keeps a failed search failed: the roof coming back brings no old photos', async () => {
    const view = await roofGone();
    act(() => road(view).moves.failed());
    await roofBack(view);
    expect(road(view).view.photos.kind).toBe('failed');
    act(() => road(view).moves.retry());
    expect(road(view).view.photos.kind).toBe('finding');
  });
});
