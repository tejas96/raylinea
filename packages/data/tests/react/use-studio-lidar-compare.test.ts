// @vitest-environment happy-dom

import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { opened, personsPlace } from './lidar-origin';
import { stored } from './studio-document-origin';
import { settle } from './studio-origin';

/**
 * Compare (the LiDAR board, frames 10–12; L22, L34): a way to look, never a change of
 * the design — no save, no Undo step. A tap meets a roof by the model's own maths, so it opens the
 * roof's sheet on either side of the line, where the drawn roofs are hidden too.
 */
describe('Compare', () => {
  it('a tap opens the roof’s sheet with the drawn roofs hidden; nothing is saved or undone', async () => {
    personsPlace();
    const view = await opened();
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.scan).toBe('in'));
    await settle();
    const saves = stored.saves.length;
    act(() => view.result.current.lidar.moves.compare(0));
    expect(view.result.current.lidar.view.compare).toBe(0);
    act(() => view.result.current.lidar.moves.tapRoof(0));
    expect(view.result.current.roofSheet?.roof).toBe(0);
    act(() => view.result.current.lidar.moves.compare(0.35));
    await settle();
    expect(stored.saves).toHaveLength(saves);
    expect(view.result.current.canUndo).toBe(false);
    // Off and on again: LiDAR opens on the drawn roofs.
    act(() => view.result.current.lidar.moves.toggle(false));
    act(() => view.result.current.lidar.moves.toggle(false));
    expect(view.result.current.lidar.view.compare).toBe(1);
  });

  it('each pin carries the roof’s height against the scan once the reads are in (L7)', async () => {
    personsPlace();
    const view = await opened();
    act(() => view.result.current.lidar.moves.toggle(false));
    await waitFor(() => expect(view.result.current.lidar.pins[0]?.gap).not.toBeNull());
    const { gap } = view.result.current.lidar.pins[0] ?? {};
    expect(['level', 'gap']).toContain(gap?.kind);
  });
});
