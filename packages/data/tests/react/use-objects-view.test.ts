// @vitest-environment happy-dom

import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { down, withATank } from './objects-tank';
import { stored } from './studio-document-origin';

/**
 * The Objects step's view tools (owner 2026-12-05, the POC's Hide, Dims and Dist):
 * they change what the screen shows and save nothing.
 */
describe('the view tools', () => {
  it('Hide takes the things off the plan and lets go of the picked one; Show brings them back', async () => {
    const view = await withATank();
    const saves = stored.saves.length;
    act(() => view.result.current.objects.moves.toggleHidden());
    expect(view.result.current.objectsDrawn.shown).toHaveLength(0);
    expect(view.result.current.objects.picked).toBeNull();
    act(() => view.result.current.objects.moves.toggleHidden());
    expect(view.result.current.objectsDrawn.shown).toHaveLength(1);
    expect(stored.saves).toHaveLength(saves);
  });

  it('Measure takes two taps and gives the length between them; a tap then places nothing', async () => {
    const view = await withATank();
    const saves = stored.saves.length;
    act(() => view.result.current.objects.moves.measure());
    act(() => {
      view.result.current.objects.moves.tapAt(down(1, 1));
    });
    expect(view.result.current.objectsDrawn.measure?.metres).toBeNull();
    act(() => {
      view.result.current.objects.moves.tapAt(down(4, 5));
    });
    expect(view.result.current.objectsDrawn.measure?.metres).toBeCloseTo(5, 6);
    act(() => view.result.current.objects.moves.stop());
    expect(view.result.current.objectsDrawn.measure).toBeNull();
    expect(stored.saves).toHaveLength(saves);
  });

  it('the edge lengths switch on and off', async () => {
    const view = await withATank();
    act(() => view.result.current.objects.moves.toggleLengths());
    expect(view.result.current.objects.state.lengths).toBe(true);
    act(() => view.result.current.objects.moves.toggleLengths());
    expect(view.result.current.objects.state.lengths).toBe(false);
  });

  it('the picked thing says where it stands: on the roof, its base and its top', async () => {
    const view = await withATank();
    const stands = view.result.current.objects.stands;
    const thing = view.result.current.objectsDrawn.shown.find((t) => t.ring === 'picked');
    expect(stands?.onRoof).toBe(true);
    expect(stands?.topM).toBeCloseTo((thing?.footM ?? 0) + (thing?.height ?? 0), 9);
  });

  it('Make it a roof takes the thing away, one save, and opens the Roof step on its outline', async () => {
    const view = await withATank();
    act(() => view.result.current.objects.moves.makeRoof());
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(0));
    expect(view.result.current.objects.here).toBe(false);
    const step = view.result.current.roofStep;
    expect(step.kind).toBe('drawing');
    // A round tank's rim, as eight corners.
    expect(step.kind === 'drawing' && step.corners).toHaveLength(8);
  });

  it('the Roof step draws none of the things and cuts no shade; the Objects step brings them back', async () => {
    const view = await withATank();
    const saves = stored.saves.length;
    act(() => view.result.current.objects.moves.leave());
    expect(view.result.current.objects.here).toBe(false);
    expect(view.result.current.objectsDrawn.shown).toHaveLength(0);
    expect(view.result.current.objectsDrawn.shadeCuts).toHaveLength(0);
    act(() => view.result.current.objects.moves.open());
    expect(view.result.current.objectsDrawn.shown).toHaveLength(1);
    // Kept unseen: nothing was saved, nothing removed.
    expect(stored.saves).toHaveLength(saves);
  });

  it('Undo in the Roof step stops at a thing the Objects step added, says where; the Objects step undoes it', async () => {
    const view = await withATank();
    const saves = stored.saves.length;
    act(() => view.result.current.objects.moves.leave());
    // Pressable, so a press can say why: nothing is undone, the bar names the step that holds it.
    expect(view.result.current.canUndo).toBe(true);
    act(() => view.result.current.moves.undo());
    expect(stored.saves).toHaveLength(saves);
    expect(view.result.current.roofStep).toMatchObject({
      said: { kind: 'walk_waits', undone: true, step: 'objects' },
    });
    act(() => view.result.current.objects.moves.open());
    act(() => view.result.current.moves.undo());
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(0));
    // Undone there, Redo in the Roof step says where it waits, and brings nothing back.
    act(() => view.result.current.objects.moves.leave());
    const after = stored.saves.length;
    act(() => view.result.current.moves.redo());
    expect(stored.saves).toHaveLength(after);
    expect(view.result.current.roofStep).toMatchObject({
      said: { kind: 'walk_waits', undone: false, step: 'objects' },
    });
  });
});
