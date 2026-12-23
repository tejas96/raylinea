import { IN_FORMATS, LIDAR_START, type Roof, type StudioDocument } from '@raylinea/domain';
import { buildingsOf } from '@raylinea/domain/studio-kernel';
import { describe, expect, it } from 'vitest';
import { lidarPicksOf } from '../../src/react/lidar-picks';
import { type LidarScreenFacts, lidarScreenOf } from '../../src/react/lidar-screen-of';

/**
 * A roof's sun on its sheet in LiDAR (S2.6, R19): the screen is handed what to say —
 * Sunlight's one figure while Sunlight shows, nothing else — and holds no rule of its own.
 */
const FACTS = { ...IN_FORMATS.roof, storeyHeightM: IN_FORMATS.storeyHeightM };
const roof: Roof = {
  id: 'a',
  corners: [
    { east: 0, north: 0 },
    { east: 8, north: 0 },
    { east: 8, north: 6 },
    { east: 0, north: 6 },
  ],
  edges: ['traced', 'traced', 'traced', 'traced'],
  tracedOn: 'sky',
  height: null,
};
const document = {
  schemaVersion: 1,
  picture: 'sky',
  drawnOn: null,
  roofs: [roof],
  pictureScale: 1,
} as StudioDocument;
/** The roof's sunlight: a share for each of its metres. */
const sunlightOf = (...shares: number[]) => ({
  a: { cellM: 1, cells: shares.map((share, at) => ({ east: at + 1, north: 1, share })) },
});
/** Two metres, a half and three quarters of the year's sun: 0.625 over the roof. */
const SUNLIGHT = sunlightOf(0.5, 0.75);
const look = (is: 'photo' | 'heights') => ({ view: { ...LIDAR_START, on: true, look: is } });

function sheetSun(over: Partial<LidarScreenFacts>) {
  const buildings = buildingsOf(document);
  const picks = lidarPicksOf({
    document,
    sheetRoof: 0,
    editable: over.editable ?? true,
    buildings,
    fits: null,
    facts: FACTS,
    heightOf: () => 3,
  });
  const screen = lidarScreenOf({
    view: { ...LIDAR_START, on: true, look: 'sunlight' },
    scan: 'in',
    mesh: null,
    photo: null,
    editable: true,
    document,
    buildings,
    picks,
    siteLineUp: { east: 0, north: 0 },
    sunlight: SUNLIGHT,
    drag: null,
    holding: false,
    onScan: false,
    movedM: null,
    mapDrag: null,
    placed: null,
    grounds: undefined,
    roofsOnly: false,
    yieldPerKwp: 1754,
    ...over,
  } as LidarScreenFacts);
  return screen.sheet?.sun;
}

describe('a roof’s sun on its sheet: Sunlight’s one figure, while Sunlight shows (R19)', () => {
  it.each<[string, Partial<LidarScreenFacts>, unknown]>([
    [
      'a place with a yield: kWh per kWp, with its share',
      {},
      { kind: 'kwh', kwh: 1096, share: 0.625 },
    ],
    [
      'a reader’s sheet: the same figure',
      { editable: false },
      { kind: 'kwh', kwh: 1096, share: 0.625 },
    ],
    [
      'a roof with no sun at all: 0 kWh, said',
      { sunlight: sunlightOf(0, 0) },
      { kind: 'kwh', kwh: 0, share: 0 },
    ],
    [
      'no yield for the place: the share alone',
      { yieldPerKwp: null },
      { kind: 'share', share: 0.625 },
    ],
    ['until its sunlight comes: nothing', { sunlight: null }, null],
    ['a roof with no metre worked: nothing', { sunlight: sunlightOf() }, null],
    ['in the Photo look, its sunlight in: nothing', look('photo'), null],
    ['in the Heights look, its sunlight in: nothing', look('heights'), null],
  ])('%s', (_why, over, sun) => {
    expect(sheetSun(over)).toEqual(sun);
  });
});
