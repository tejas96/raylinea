// @vitest-environment happy-dom

import { siteGridsOf } from '@raylinea/domain/studio-kernel';
import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { readSiteInPlace } from '../../src/react/site-readers';
import { useStreetSunlight } from '../../src/react/use-street-sunlight';
import { box, opened, personsPlace, scanned, TRACED } from './lidar-origin';
import { stored } from './studio-document-origin';
import { origin, SANGLI } from './studio-origin';

/**
 * Sunlight on the whole street (S2.6, H8): with Sunlight on in LiDAR the street's
 * metres fill in band by band from the one shade model, so a roof's metre on the street reads as
 * the roof's own; a small device works the roofs alone and says so.
 */
const ON_BLOCK = { ...TRACED, corners: box(3, 2, 13, 10), height: null };
/**
 * The scan here is 32 m a side: the whole street is worked a metre at a time by the kernel itself,
 * in place, and with coverage on a 60 m street takes longer than a test may. 32 m holds the block
 * and the roof on it, with ground all round.
 */
const SCAN_M = 32;
/** The whole street worked, a band at a time: the time that takes on a loaded machine. */
const STREET_MS = 8_000;
const TEST_MS = 15_000;

async function sunlightOn(readers = readSiteInPlace) {
  origin.site = { ...origin.site, pin: SANGLI.pin };
  personsPlace();
  const view = await opened(true, scanned(0, SCAN_M), readers, ON_BLOCK);
  act(() => view.result.current.lidar.moves.toggle(false));
  act(() => view.result.current.lidar.moves.look('sunlight'));
  return view;
}

describe('Sunlight on the street', () => {
  it(
    'fills the whole scan, a metre a cell; a roof’s metre reads as the roof’s own',
    async () => {
      const view = await sunlightOn();
      // The kernel works in place here, a band at a time, with no worker: give it the time it takes.
      await waitFor(() => expect(view.result.current.site.street?.rowsDone).toBe(SCAN_M), {
        timeout: STREET_MS,
      });
      const street = view.result.current.site.street;
      expect(street?.box).toMatchObject({
        west: -SCAN_M / 2,
        south: -SCAN_M / 2,
        cellM: 1,
        cols: SCAN_M,
        rows: SCAN_M,
      });
      expect(street?.roofsOnly).toBe(false);
      await waitFor(() => expect(view.result.current.site.sunlight).not.toBeNull(), {
        timeout: STREET_MS,
      });
      const cell = view.result.current.site.sunlight?.[TRACED.id]?.cells[0];
      if (street === null || street === undefined || cell === undefined) throw new Error('no sun');
      const { box: at } = street;
      const share =
        street.shares[
          Math.floor(cell.north - at.south) * at.cols + Math.floor(cell.east - at.west)
        ];
      expect(share).toBeCloseTo(cell.share, 6);
    },
    TEST_MS,
  );

  it(
    'the street stands where the map is lined up, as the shade model’s ground does; the key reads it',
    async () => {
      stored.document = {
        ...stored.document,
        site: {
          dataStamp: { source: 'google_solar', quality: 'base', dataOn: '2025-10-17' },
          lineUp: { east: 2, north: -1, lift: 0 },
        },
      };
      const view = await sunlightOn();
      await waitFor(() => expect(view.result.current.site.street?.rowsDone).toBe(SCAN_M), {
        timeout: STREET_MS,
      });
      // The map is lined up 2 m east and 1 m south: the street stands there too.
      expect(view.result.current.site.street?.box).toMatchObject({
        west: -SCAN_M / 2 + 2,
        south: -SCAN_M / 2 - 1,
      });
      const all = Array.from(view.result.current.site.street?.shares ?? []);
      const shares = all.filter(Number.isFinite).sort((a, b) => a - b);
      // Roofs only (L3): the street's ground is not worked.
      expect(shares.length).toBeGreaterThan(0);
      expect(shares.length).toBeLessThan(all.length);
      // The key (L21): the roofs' low, its lowest twentieth left out, to the place's full sun.
      const low = shares[Math.round(0.05 * (shares.length - 1))] ?? 0;
      expect(view.result.current.site.sunlightKey).toEqual({
        low: Math.floor(Math.round(low * 1e8) / 1e6) / 100,
        high: 1,
      });
    },
    TEST_MS,
  );

  it(
    'a small device works the roofs alone, with a metre round them, and says so',
    async () => {
      const view = await sunlightOn({ ...readSiteInPlace, device: { cores: 4, memoryGb: null } });
      await waitFor(() => expect(view.result.current.site.street?.roofsOnly).toBe(true), {
        timeout: STREET_MS,
      });
      expect(view.result.current.site.street?.box).toMatchObject({
        west: 2,
        south: 1,
        cols: 12,
        rows: 10,
      });
    },
    TEST_MS,
  );

  it('Sunlight off: no street', async () => {
    const view = await sunlightOn();
    act(() => view.result.current.lidar.moves.look('photo'));
    expect(view.result.current.site.street).toBeNull();
  });
});

describe('a small device with no roof drawn', () => {
  it('asks for no street at all, and says it is settled: the key never waits for nothing (review #6)', async () => {
    const data = scanned();
    const street = vi.fn(readSiteInPlace.street);
    const drawn = {
      roofs: [],
      scene: { prisms: [], faces: [], levels: [] },
      lineUp: { east: 0, north: 0, lift: 0 },
    };
    const { result } = renderHook(() =>
      useStreetSunlight({
        on: true,
        data,
        grids: siteGridsOf(data.areas, data.buildings),
        drawn,
        pin: SANGLI.pin,
        readers: { street, device: { cores: 4, memoryGb: null } },
      }),
    );
    await new Promise((settled) => setTimeout(settled, 50));
    expect(street).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({
      rowsDone: 0,
      box: { cols: 0, rows: 0 },
      roofsOnly: true,
    });
  });
});
