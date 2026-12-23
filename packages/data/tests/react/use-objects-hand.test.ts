// @vitest-environment happy-dom

import { OBJECT_KIND_FACTS } from '@raylinea/domain';
import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { down, withATank } from './objects-tank';
import { stored } from './studio-document-origin';

/**
 * The hand on a thing in the Objects step (frames 7 and 10), through the studio's own
 * hook: a press on the picked thing takes hold of it, the thing follows the drag with its lengths to
 * the two nearest sides, and one release is one save and one Undo step.
 */
describe('dragging a thing', () => {
  it('a press off the picked thing is the camera’s; on it, the thing is held', async () => {
    const view = await withATank();
    expect(view.result.current.objects.moves.grab(down(8, 7))).toBe(false);
    let held = false;
    act(() => {
      held = view.result.current.objects.moves.grab(down(4, 3));
    });
    expect(held).toBe(true);
  });

  it('the thing follows the drag with its two lengths, and one release is one save', async () => {
    const view = await withATank();
    const saves = stored.saves.length;
    act(() => {
      view.result.current.objects.moves.grab(down(4, 3));
    });
    act(() => view.result.current.objects.moves.dragTo(down(6, 5)));
    act(() => view.result.current.objects.moves.dragTo(down(7, 2)));
    const tank = view.result.current.objectsDrawn.shown.find((thing) => thing.ring === 'picked');
    expect(tank?.at).toEqual({ east: 7, north: 2 });
    // Nearest: the south side, then the east side — each its own way.
    const ways = view.result.current.objectsDrawn.lengths.map(({ way }) => [
      Math.round(way.east),
      Math.round(way.north),
    ]);
    expect(ways).toEqual([
      [0, -1],
      [1, 0],
    ]);
    // Nothing is saved while it is held.
    expect(stored.saves).toHaveLength(saves);
    act(() => view.result.current.objects.moves.drop());
    await waitFor(() =>
      expect(stored.saves.at(-1)?.objects?.[0]?.at).toEqual({ east: 7, north: 2 }),
    );
    expect(stored.saves).toHaveLength(saves + 1);
    act(() => view.result.current.moves.undo());
    expect(view.result.current.document?.objects?.[0]?.at).toEqual({ east: 4, north: 3 });
  });

  it('a quick flick — its last move and its release before the studio draws again — is kept', async () => {
    const view = await withATank();
    act(() => {
      view.result.current.objects.moves.grab(down(4, 3));
    });
    act(() => {
      view.result.current.objects.moves.dragTo(down(6, 5));
      view.result.current.objects.moves.drop();
    });
    await waitFor(() =>
      expect(stored.saves.at(-1)?.objects?.[0]?.at).toEqual({ east: 6, north: 5 }),
    );
  });

  it('a drag that only crossed what nothing stands on — a wall, the sky — keeps no step', async () => {
    const view = await withATank();
    const saves = stored.saves.length;
    const past = view.result.current.canUndo;
    act(() => {
      view.result.current.objects.moves.grab(down(4, 3));
    });
    act(() => view.result.current.objects.moves.dragTo(() => null));
    act(() => view.result.current.objects.moves.drop());
    expect(stored.saves).toHaveLength(saves);
    expect(view.result.current.document?.objects?.[0]?.at).toEqual({ east: 4, north: 3 });
    expect(view.result.current.canUndo).toBe(past);
    act(() => view.result.current.moves.undo());
    expect(view.result.current.document?.objects ?? []).toHaveLength(0);
  });

  it('dragged off the roof it stands on the ground; a drag let go of puts nothing back wrong', async () => {
    const view = await withATank();
    act(() => {
      view.result.current.objects.moves.grab(down(4, 3));
    });
    act(() => view.result.current.objects.moves.dragTo(down(14, 3)));
    act(() => view.result.current.objects.moves.drop());
    await waitFor(() =>
      expect(stored.saves.at(-1)?.objects?.[0]?.at).toEqual({ east: 14, north: 3 }),
    );
    expect(stored.saves.at(-1)?.objects?.[0]?.on).toBeUndefined();
    const saves = stored.saves.length;
    act(() => {
      view.result.current.objects.moves.grab(down(14, 3));
    });
    act(() => view.result.current.objects.moves.dragTo(down(2, 2)));
    act(() => view.result.current.objects.moves.dropCancel());
    expect(view.result.current.objectsDrawn.shown[0]?.at).toEqual({ east: 14, north: 3 });
    expect(stored.saves).toHaveLength(saves);
  });
});

describe('placing and typing a gap', () => {
  /** What the pointer sees of the ground where it is: 5 cm a pixel, a mouse. */
  const MOUSE = { metresPerPixel: 0.05, touch: false };

  it('the copy waiting is pulled flush to a wall near it, and the pill places it there', async () => {
    const view = await withATank();
    act(() => view.result.current.objects.moves.pickKind('dish'));
    let stands = false;
    act(() => {
      stands = view.result.current.objects.moves.hoverAt(down(1, 4), MOUSE);
    });
    expect(stands).toBe(true);
    const ghost = view.result.current.objectsDrawn.shown.find((thing) => thing.id === 'ghost');
    // A dish about 0.6 m wide, some 0.5 m from the west side's face: within the mouse's 0.6 m
    // reach — 12 pixels at 5 cm — it stands flush to it.
    const half = OBJECT_KIND_FACTS.dish.size.width / 2;
    expect(ghost?.at.east).toBeCloseTo(half + wallOf(view));
    expect(view.result.current.objectsDrawn.guides).toHaveLength(1);
    expect(view.result.current.objects.aimed).toBe(true);
    act(() => view.result.current.objects.moves.placeHere());
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(2));
    expect(stored.saves.at(-1)?.objects?.[1]?.at.east).toBeCloseTo(half + wallOf(view), 2);
  });

  it('a gap typed moves the picked thing until that gap is the length: one save, one Undo', async () => {
    const view = await withATank();
    const [first] = view.result.current.objectsDrawn.lengths;
    if (first === undefined) throw new Error('no length');
    act(() => view.result.current.objects.moves.openLength(first.side));
    expect(view.result.current.objects.state.length).toEqual({
      side: first.side,
      metres: first.metres,
    });
    act(() => view.result.current.objects.moves.setLength(1));
    await waitFor(() =>
      expect(
        view.result.current.objectsDrawn.lengths.find((l) => l.side === first.side)?.metres,
      ).toBeCloseTo(1),
    );
    expect(view.result.current.objects.state.panel).toBeNull();
    act(() => view.result.current.moves.undo());
    expect(view.result.current.document?.objects?.[0]?.at).toEqual({ east: 4, north: 3 });
  });
});

/** The west side's inner face: the roof's own edge, or its wall's inner face where it has one. */
function wallOf(view: {
  result: {
    current: { scene: { prisms: readonly { part: string; outer: readonly { east: number }[] }[] } };
  };
}) {
  const walls = view.result.current.scene.prisms.filter((prism) => prism.part === 'parapet');
  const west = walls.map((wall) => Math.max(...wall.outer.map((p) => p.east))).filter((e) => e < 1);
  return west.length === 0 ? 0 : Math.max(...west);
}

describe('tap a bump', () => {
  it('with no height data, a tap on the roof that meets no thing names nothing', async () => {
    const view = await withATank();
    act(() => view.result.current.objects.moves.pick(null));
    act(() => {
      view.result.current.objects.moves.tapAt(down(8, 6));
    });
    expect(view.result.current.objects.picked).toBeNull();
    expect(view.result.current.objects.note).toBeNull();
  });
});

describe('a neighbour by hand', () => {
  it('with no height data, a neighbour lands as a box at its usual size, for a person to size', async () => {
    const view = await withATank();
    act(() => view.result.current.objects.moves.pickKind('neighbour'));
    act(() => {
      view.result.current.objects.moves.tapAt(down(16, 3));
    });
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(2));
    const block = stored.saves.at(-1)?.objects?.[1];
    expect(block?.kind).toBe('neighbour');
    expect(block?.outline).toBeUndefined();
    expect(block?.height.metres).toBeCloseTo(OBJECT_KIND_FACTS.neighbour.size.height);
    expect(block?.height.tier).toBe('assumed');
  });
});
