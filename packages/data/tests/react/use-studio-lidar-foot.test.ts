// @vitest-environment happy-dom

import { act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { opened, personsPlace } from './lidar-origin';
import { origin, SANGLI, settle } from './studio-origin';

/**
 * One thing at a phone's foot (the LiDAR board, L24): LiDAR's rows and the time strip
 * never stand there together. Opening the rows closes the strip; opening the strip closes the rows.
 * On a wide screen the strip comes with LiDAR and the rows never fold, so neither closes the other.
 */
describe('LiDAR’s rows and the time strip at the foot', () => {
  async function lidarOn(phone: boolean) {
    origin.site = { ...origin.site, pin: SANGLI.pin };
    personsPlace();
    const view = await opened();
    act(() => view.result.current.lidar.moves.toggle(phone));
    await settle();
    return view;
  }

  it('a phone: the rows close the strip, and the strip closes the rows', async () => {
    const view = await lidarOn(true);
    act(() => view.result.current.moves.openSun());
    expect(view.result.current.sunBar.view).not.toBeNull();
    act(() => view.result.current.lidar.moves.rows(true));
    expect(view.result.current.lidar.view.rows).toBe(true);
    expect(view.result.current.sunBar.view).toBeNull();
    act(() => view.result.current.moves.openSun());
    expect(view.result.current.sunBar.view).not.toBeNull();
    expect(view.result.current.lidar.view.rows).toBe(false);
  });

  it('a wide screen: the strip LiDAR holds stays open, and nothing folds', async () => {
    const view = await lidarOn(false);
    expect(view.result.current.sunBar.view).not.toBeNull();
    act(() => view.result.current.lidar.moves.rows(true));
    expect(view.result.current.sunBar.view).not.toBeNull();
    expect(view.result.current.lidar.view.rows).toBe(false);
  });
});
