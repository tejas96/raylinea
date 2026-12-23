// @vitest-environment happy-dom

import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { objectSizeHandles } from '../../src/react/objects-size';
import { down, withATank } from './objects-tank';
import { stored } from './studio-document-origin';

/**
 * A picked thing turned and resized (owner 2026-12-05): its turn and its size handles,
 * each held and shown at once, kept as one save and one Undo step.
 */
describe('turning a thing', () => {
  it('a thing round in plan has no turn to set; one with sides has', async () => {
    const view = await withATank();
    expect(view.result.current.objects.picked?.turnable).toBe(false);
    act(() => view.result.current.objects.moves.pickKind('water_tank_stand'));
    act(() => {
      view.result.current.objects.moves.tapAt(down(7, 5));
    });
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(2));
    expect(view.result.current.objects.picked?.kind).toBe('water_tank_stand');
    expect(view.result.current.objects.picked?.turnable).toBe(true);
  });

  const shownTurn = (view: Awaited<ReturnType<typeof withATank>>) =>
    view.result.current.objectsDrawn.shown.find((t) => t.ring === 'picked')?.turnDeg;

  it('a turn held on its slider shows at once and is kept as one save; one Undo takes it back', async () => {
    const view = await withATank();
    const saves = stored.saves.length;
    act(() => view.result.current.objects.moves.slideTurn(30));
    expect(shownTurn(view)).toBe(30);
    expect(view.result.current.objects.picked?.turnDeg).toBe(30);
    expect(stored.saves).toHaveLength(saves);
    act(() => view.result.current.objects.moves.keep());
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.[0]?.turnDeg).toBe(30));
    expect(stored.saves).toHaveLength(saves + 1);
    act(() => view.result.current.moves.undo());
    expect(shownTurn(view)).toBe(0);
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.[0]?.turnDeg).toBe(0));
  });

  it('a handle held resizes and moves the thing at once, kept as one save; one Undo takes it back', async () => {
    const view = await withATank();
    const before = view.result.current.objectsDrawn.shown.find((t) => t.ring === 'picked');
    const saved = stored.saves.at(-1)?.objects?.[0];
    if (before === undefined || saved === undefined) throw new Error('a tank picked');
    const saves = stored.saves.length;
    // Its north-east corner pulled 1 m east and 1 m north: 1 m wider and deeper, the middle half that.
    const frame = { ...before, turnDeg: 0 };
    const corner = {
      east: before.at.east + before.width / 2 + 1,
      north: before.at.north + before.depth / 2 + 1,
    };
    act(() => view.result.current.objects.moves.slideSize(frame, { across: 1, along: 1 }, corner));
    const held = view.result.current.objectsDrawn.shown.find((t) => t.ring === 'picked');
    expect(held?.width).toBeCloseTo(before.width + 1, 9);
    expect(held?.depth).toBeCloseTo(before.depth + 1, 9);
    expect(held?.at.east).toBeCloseTo(before.at.east + 0.5, 9);
    expect(held?.at.north).toBeCloseTo(before.at.north + 0.5, 9);
    expect(view.result.current.objects.picked?.width.setBy).toBe('person');
    expect(stored.saves).toHaveLength(saves);
    act(() => view.result.current.objects.moves.keep());
    await waitFor(() =>
      expect(stored.saves.at(-1)?.objects?.[0]?.width.metres).toBeCloseTo(
        saved.width.metres + 1,
        9,
      ),
    );
    const kept = stored.saves.at(-1)?.objects?.[0];
    expect(kept?.depth.metres).toBeCloseTo(saved.depth.metres + 1, 9);
    expect(kept?.at.east).toBeCloseTo(saved.at.east + 0.5, 9);
    expect(kept?.at.north).toBeCloseTo(saved.at.north + 0.5, 9);
    expect(stored.saves).toHaveLength(saves + 1);
    act(() => view.result.current.moves.undo());
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.[0]?.at).toEqual(saved.at));
  });

  it('a turn the system takes away is let go unkept: nothing saved, the thing as it was', async () => {
    const view = await withATank();
    const saves = stored.saves.length;
    act(() => view.result.current.objects.moves.slideTurn(45));
    expect(shownTurn(view)).toBe(45);
    act(() => view.result.current.objects.moves.dropHeld());
    expect(shownTurn(view)).toBe(0);
    expect(stored.saves).toHaveLength(saves);
  });

  it('Turn 90° from the bar turns a quarter each press, past 180° round to −90°, one save each', async () => {
    const view = await withATank();
    for (const kept of [90, 180, -90]) {
      act(() => view.result.current.objects.moves.turnQuarter());
      await waitFor(() => expect(stored.saves.at(-1)?.objects?.[0]?.turnDeg).toBe(kept));
    }
    act(() => view.result.current.moves.undo());
    expect(shownTurn(view)).toBe(180);
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.[0]?.turnDeg).toBe(180));
  });

  it.each([
    [200, -160],
    [-180, 180],
    [360, 0],
  ])('a turn typed as %s° is kept as %s°', async (typed, kept) => {
    const view = await withATank();
    act(() => view.result.current.objects.moves.setTurn(typed));
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.[0]?.turnDeg).toBe(kept));
  });

  it('a locked thing is not dragged and has no size handles; freed, it is again', async () => {
    const view = await withATank();
    const handles = () => objectSizeHandles(view.result.current.objectsDrawn.shown);
    expect(handles()).not.toBeNull();
    act(() => view.result.current.objects.moves.lock(true));
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.[0]?.locked).toBe(true));
    expect(view.result.current.objects.picked?.locked).toBe(true);
    expect(view.result.current.objects.picked?.canMove).toBe(false);
    expect(handles()).toBeNull();
    expect(view.result.current.objects.moves.grab(down(4, 3))).toBe(false);
    // Its gap figures are read, never typed: no box opens.
    act(() => view.result.current.objects.moves.openLength(0));
    expect(view.result.current.objects.state.panel).toBeNull();
    act(() => view.result.current.objects.moves.lock(false));
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.[0]).not.toHaveProperty('locked'));
    expect(handles()).not.toBeNull();
    let held = false;
    act(() => {
      held = view.result.current.objects.moves.grab(down(4, 3));
    });
    expect(held).toBe(true);
  });

  it('a round tank made a box is a plain box that may be turned; its own shape again is the model', async () => {
    const view = await withATank();
    const shown = () => view.result.current.objectsDrawn.shown.find((t) => t.ring === 'picked');
    expect(view.result.current.objects.picked?.shape).toBe('round');
    act(() => view.result.current.objects.moves.setShape('box'));
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.[0]?.shape).toBe('box'));
    expect(shown()?.form).toBe('box');
    expect(shown()?.model).toBeNull();
    expect(shown()?.roundInPlan).toBe(false);
    expect(view.result.current.objects.picked?.turnable).toBe(true);
    act(() => view.result.current.objects.moves.setShape('round'));
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.[0]).not.toHaveProperty('shape'));
    expect(shown()?.model).not.toBeNull();
    expect(shown()?.roundInPlan).toBe(true);
  });

  it('a slider let go where the size stood keeps nothing: no save, the size stays the system’s', async () => {
    const view = await withATank();
    const saves = stored.saves.length;
    const width = view.result.current.objects.picked?.width;
    if (width === undefined) throw new Error('a tank picked');
    act(() => view.result.current.objects.moves.slide('width', width.metres));
    act(() => view.result.current.objects.moves.keep());
    expect(stored.saves).toHaveLength(saves);
    expect(view.result.current.objects.picked?.width.setBy).toBe('system');
  });
});
