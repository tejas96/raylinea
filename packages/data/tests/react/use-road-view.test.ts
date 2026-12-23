// @vitest-environment happy-dom

import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { bigWithPhoto, onSky, photoAt, road } from './road-view-origin';
import { stored } from './studio-document-origin';

/**
 * The road view through the real client: the screen tells what the map
 * provider's viewer found; the hook picks the photo for each side, holds the line-up live under a
 * drag and saves it once, with the design, as `site.roadLineUp`.
 */

describe('the road view opens beside the design, in the top view', () => {
  it('opens and closes by its tool, and focus mode follows', async () => {
    const view = await onSky();
    expect(view.result.current.focus(false).road).toBe('shown');
    act(() => road(view).moves.toggle());
    expect(road(view).view.open).toBe('beside');
    // A phone gives the photo the foot alone.
    expect(view.result.current.focus(true).pencil).toBe('hidden');
    expect(view.result.current.focus(false).pencil).toBe('shown');
    act(() => road(view).moves.toggle());
    expect(road(view).view.open).toBe('closed');
  });

  it('asks the provider out from each side of the roof, 10 m to 70 m', async () => {
    const view = await onSky();
    // Closed, it reads nothing of the roofs: a roof dragged draws nothing of it again.
    expect(road(view).asks).toBeNull();
    act(() => road(view).moves.toggle());
    const asks = road(view).asks;
    expect(asks).not.toBeNull();
    expect(asks).toHaveLength(16);
    const nowhere = { latitude: 0, longitude: 0 };
    // The roof's north wall is 8 m north; its east wall 10 m east.
    const north = road(view).toGround(asks?.[0] ?? nowhere);
    expect(north.east).toBeCloseTo(5, 3);
    expect(north.north).toBeCloseTo(18, 3);
    const farEast = road(view).toGround(asks?.[7] ?? nowhere);
    expect(farEast.east).toBeCloseTo(80, 3);
    expect(farEast.north).toBeCloseTo(4, 3);
  });

  it('stays open in the 3D view (board frame 20), and closes in LiDAR', async () => {
    const view = await onSky();
    act(() => road(view).moves.toggle());
    act(() => view.result.current.moves.see('3d'));
    await waitFor(() => expect(view.result.current.view).toBe('3d'));
    expect(road(view).view.open).toBe('beside');
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(road(view).view.open).toBe('closed'));
  });

  it('closes in a side view', async () => {
    const view = await onSky();
    act(() => road(view).moves.toggle());
    act(() => view.result.current.moves.see('north'));
    await waitFor(() => expect(road(view).view.open).toBe('closed'));
  });
});

describe('the photo for each side', () => {
  it('is the provider’s photo that stands on that side and sees the roof', async () => {
    const view = await onSky();
    act(() => road(view).moves.toggle());
    act(() =>
      road(view).moves.found([photoAt(view, 'north', 5, 30), photoAt(view, 'east', 40, 4)]),
    );
    const { photos } = road(view).view;
    expect(photos.kind).toBe('found');
    expect(photos.kind === 'found' ? photos.sides.north?.id : null).toBe('north');
    expect(photos.kind === 'found' ? photos.sides.east?.id : null).toBe('east');
    expect(photos.kind === 'found' ? photos.sides.south : 0).toBeNull();
    // It opens on the nearest: the north street's.
    expect(road(view).photo?.id).toBe('north');
    act(() => road(view).moves.side('east'));
    expect(road(view).photo?.id).toBe('east');
  });

  it('is first a photo that sees the roof; one whose lens looks at a wall is a side’s only with no other', async () => {
    const view = await onSky();
    act(() => road(view).moves.toggle());
    const east = () => {
      const { photos } = road(view).view;
      return photos.kind === 'found' ? photos.sides.east?.id : null;
    };
    // Three metres from the 9 m block the scan holds, on its far side from the roof.
    const behind = photoAt(view, 'behind', 16, 6);
    act(() => road(view).moves.found([behind]));
    expect(east()).toBe('behind');
    act(() => road(view).moves.found([behind, photoAt(view, 'east', 40, 4)]));
    expect(east()).toBe('east');
  });

  it('is none when the provider holds none here, and the search can be tried again after it failed', async () => {
    const view = await onSky();
    act(() => road(view).moves.toggle());
    act(() => road(view).moves.found([]));
    expect(road(view).view.photos.kind).toBe('none');
    act(() => road(view).moves.failed());
    expect(road(view).view.photos.kind).toBe('failed');
    act(() => road(view).moves.retry());
    expect(road(view).view.photos.kind).toBe('finding');
  });

  it('follows the person who walks to another photo, until a side is picked again', async () => {
    const view = await onSky();
    act(() => road(view).moves.toggle());
    act(() => road(view).moves.found([photoAt(view, 'north', 5, 30)]));
    act(() => road(view).moves.walked(photoAt(view, 'next', 15, 30)));
    expect(road(view).photo?.id).toBe('next');
    act(() => road(view).moves.side('north'));
    expect(road(view).photo?.id).toBe('north');
  });
});

describe('line up, once per house', () => {
  it('says the design is not on the roof yet, until the house is lined up', async () => {
    const view = await bigWithPhoto();
    expect(road(view).note).toBe('not_lined_up');
    act(() => road(view).moves.lineUp());
    expect(road(view).view.lining).toBe(true);
    expect(road(view).note).toBeNull();
  });

  it('a drag shows while the hand moves and saves once on release; one Undo takes it back', async () => {
    const view = await bigWithPhoto();
    act(() => road(view).moves.lineUp());
    const before = stored.saves.length;
    act(() => road(view).moves.drag({ east: 0.4, north: 1, lift: 0 }, false));
    expect(road(view).lineUp).toEqual({ east: 0.4, north: 1, lift: 0 });
    expect(road(view).linedUp).toBe(false);
    act(() => road(view).moves.drag({ east: 0.5, north: 1.2, lift: 0 }, true));
    await waitFor(() => expect(stored.saves).toHaveLength(before + 1));
    expect(stored.saves.at(-1)?.site?.roadLineUp).toEqual({ east: 0.5, north: 1.2, lift: 0 });
    expect(road(view).linedUp).toBe(true);
    expect(road(view).movedM).toBeCloseTo(1.3, 6);
    act(() => road(view).moves.done());
    expect(road(view).note).toBeNull();
    act(() => view.result.current.moves.undo());
    expect(road(view).linedUp).toBe(false);
  });

  it('a drag that is taken away shows nothing more: the arrows after it still show', async () => {
    const view = await bigWithPhoto();
    act(() => road(view).moves.lineUp());
    const before = stored.saves.length;
    act(() => road(view).moves.drag({ east: 2, north: 1, lift: 0 }, false));
    act(() => road(view).moves.drag(null, false));
    expect(road(view).lineUp).toEqual({ east: 0, north: 0, lift: 0 });
    // Taken away as the finger lifts: the same, and nothing is saved.
    act(() => road(view).moves.drag({ east: 2, north: 1, lift: 0 }, false));
    act(() => road(view).moves.drag(null, true));
    expect(road(view).lineUp).toEqual({ east: 0, north: 0, lift: 0 });
    expect(road(view).linedUp).toBe(false);
    expect(stored.saves).toHaveLength(before);
    act(() => road(view).moves.nudge(1, 0, 0));
    expect(road(view).lineUp.east).toBe(0.1);
    act(() => view.result.current.moves.undo());
    expect(road(view).linedUp).toBe(false);
  });

  it('arrow keys pressed close together are one Undo step', async () => {
    const view = await bigWithPhoto();
    act(() => road(view).moves.lineUp());
    // Looking north: right on the photo is east.
    act(() => road(view).moves.key(1, 0, 0, 1));
    act(() => road(view).moves.key(1, 0, 0, 1));
    act(() => road(view).moves.key(0, 1, 0, 1));
    expect(road(view).lineUp).toEqual({ east: 0.2, north: 0, lift: 0.1 });
    act(() => view.result.current.moves.undo());
    expect(road(view).linedUp).toBe(false);
  });

  it('each arrow of the sheet is its own Undo step, and Back to automatic takes the line-up away', async () => {
    const view = await bigWithPhoto();
    act(() => road(view).moves.lineUp());
    act(() => road(view).moves.nudge(1, 0, 0));
    act(() => road(view).moves.nudge(1, 0, 0));
    expect(road(view).lineUp.east).toBe(0.2);
    act(() => view.result.current.moves.undo());
    expect(road(view).lineUp.east).toBe(0.1);
    act(() => road(view).moves.reset());
    expect(road(view).linedUp).toBe(false);
  });

  it('is not a reader’s: the sheet never opens, and the note says who lines it up', async () => {
    const view = await bigWithPhoto(false);
    expect(road(view).note).toBe('view_only');
    act(() => road(view).moves.lineUp());
    expect(road(view).view.lining).toBe(false);
    // Nothing opened, so nothing was put away either.
    expect(road(view).note).toBe('view_only');
    const before = stored.saves.length;
    act(() => road(view).moves.drag({ east: 1, north: 1, lift: 0 }, true));
    expect(stored.saves).toHaveLength(before);
  });
});

describe('the design on the photo', () => {
  /** The viewer looking south from the north street, at a desktop's box. */
  const LOOK = { headingDeg: 180, pitchDeg: 10, zoom: 1, width: 1200, height: 800 };
  const ROOM = { fromSides: 24, apart: 44 };

  it('is the roof’s edge that faces the street, with two grips while the house is lined up', async () => {
    const view = await bigWithPhoto();
    const shown = road(view).draw.edges(LOOK, ROOM, false);
    expect(shown.lines).toHaveLength(1);
    expect(shown.lineUp).toBeNull();
    const lining = road(view).draw.edges(LOOK, ROOM, true);
    expect(lining.lineUp?.grips).toHaveLength(2);
    // Each grip holds a point of the north edge (north 8).
    expect(lining.lineUp?.grips[0]?.holds.north).toBeCloseTo(8, 6);
  });

  it('a grip dragged gives the line-up that puts its point under the finger', async () => {
    const view = await bigWithPhoto();
    const { draw, lineUp } = road(view);
    const grip = draw.edges(LOOK, ROOM, true).lineUp?.grips[0];
    expect(grip).toBeDefined();
    if (grip === undefined) return;
    const to = { x: grip.at.x + 60, y: grip.at.y };
    const next = draw.dragged({ look: LOOK, lineUp }, grip, to);
    expect(next).not.toEqual(lineUp);
    // Under the new line-up the held point shows where the finger is, to the 10 cm the line-up keeps.
    act(() => road(view).moves.lineUp());
    act(() => road(view).moves.drag(next, false));
    const [now] = road(view).draw.held(LOOK, [grip]);
    expect(Math.abs((now?.x ?? 0) - to.x)).toBeLessThan(6);
    // The drag is reckoned from where it began: the same finger gives the same line-up again.
    expect(road(view).draw.dragged({ look: LOOK, lineUp }, grip, to)).toEqual(next);
  });

  it('first looks at the house, and up at the roof’s edge', async () => {
    const view = await bigWithPhoto();
    // The photo stands at (5, 30), due north of the roofs' middle (5, 4): it looks south.
    expect(road(view).aim?.headingDeg).toBeCloseTo(180, 6);
    expect(road(view).aim?.pitchDeg).toBeGreaterThanOrEqual(0);
    expect(road(view).aim?.pitchDeg).toBeLessThan(50);
  });

  it('is nothing before a photo shows', async () => {
    const view = await onSky();
    act(() => road(view).moves.toggle());
    expect(road(view).draw.edges(LOOK, ROOM, true)).toEqual({ lines: [], lineUp: null });
    expect(road(view).draw.coneHalfDeg(1)).toBeCloseTo(45, 6);
    expect(road(view).aim).toBeNull();
  });
});

describe('the way back', () => {
  it('closes the sheet, then the big view, then the road view', async () => {
    const view = await bigWithPhoto();
    act(() => road(view).moves.lineUp());
    act(() => view.result.current.moves.back());
    expect(road(view).view.lining).toBe(false);
    expect(road(view).view.open).toBe('big');
    act(() => view.result.current.moves.back());
    expect(road(view).view.open).toBe('beside');
    act(() => view.result.current.moves.back());
    expect(road(view).view.open).toBe('closed');
  });
});
