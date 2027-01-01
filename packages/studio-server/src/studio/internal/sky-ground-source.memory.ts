import type { SkyGround } from '@raylinea/contracts';
import {
  type Coordinate,
  type DesignMount,
  reachOf,
  TILE_ADDRESS_SLOTS,
  TILE_ZOOM_MAX,
} from '@raylinea/domain';
import type { SkyGroundSource } from './sky-ground-source';
import { uncoveredLatitude } from './sky-picture-source.memory';

/** An address no suite loads: the test suites never reach a third party. */
const TEST_HOST = 'https://ground.invalid';
/** A test session ends two weeks on, as Google's do. */
const TEST_SESSION_MS = 1_209_600_000;
/** The test pictures' zooms and half-sides in metres: a roof design's wide and wider pictures. */
const WIDE = { zoom: 18, half: 200 } as const;
const WIDER = { zoom: 17, half: 365 } as const;
/** A test picture's side in pixels. */
const SIDE_PX = 1_280;

/**
 * The test suites' ground plan: every pin has a wide picture 400 m across and a wider one 730 m
 * across, at test addresses, except one at `uncoveredLatitude`.
 */
export class MemorySkyGroundSource implements SkyGroundSource {
  readonly setUp = true;

  async groundAt(pin: Coordinate, mount: DesignMount, now: number): Promise<SkyGround | null> {
    if (pin.latitude === uncoveredLatitude) return null;
    const picture = ({ zoom, half }: { readonly zoom: number; readonly half: number }) => ({
      address: `${TEST_HOST}/static/${zoom}`,
      zoom,
      metresPerPixel: (2 * half) / SIDE_PX,
      west: -half,
      south: -half,
      east: half,
      north: half,
    });
    const reach = reachOf(mount);
    const { zoom, column, row } = TILE_ADDRESS_SLOTS;
    return {
      kind: 'ground',
      source: 'google',
      pin: { latitude: pin.latitude, longitude: pin.longitude },
      wide: picture(WIDE),
      wider: picture(WIDER),
      reach,
      tiles: {
        address: `${TEST_HOST}/tiles/${zoom}/${column}/${row}`,
        endsAt: new Date(now + TEST_SESSION_MS).toISOString(),
      },
      sharpestZoom: TILE_ZOOM_MAX,
      zoomAreas: [{ zoom: TILE_ZOOM_MAX, ...reach }],
      credits: [{ zoom: TILE_ZOOM_MAX, line: 'Test imagery' }],
    };
  }
}
