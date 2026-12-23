import { IN_FORMATS, type StudioDocument } from '@raylinea/domain';
import { siteGridsOf } from '@raylinea/domain/studio-kernel';
import { describe, expect, it } from 'vitest';
import { sunRoofsAt } from '../../src/react/site-surface';
import { box, scanned, TRACED } from './lidar-origin';

/** The shade model stands each drawn roof on its building's ground. */
const FACTS = { ...IN_FORMATS.roof, storeyHeightM: IN_FORMATS.storeyHeightM };
const roof = {
  ...TRACED,
  corners: box(3, 2, 13, 10),
  height: { metres: 9, setBy: 'person' as const },
};
const design = {
  schemaVersion: 1,
  picture: 'sky',
  drawnOn: null,
  roofs: [roof],
  pictureScale: 1,
} as unknown as StudioDocument;

describe('the drawn roofs as the shade model reads them', () => {
  it.each([
    ['on a site 2 m up: on that ground', 2, 11],
    ['on flat ground: on the datum', 0, 9],
  ])('%s', (_why, groundM, topM) => {
    const data = scanned(groundM);
    const grids = siteGridsOf(data.areas, data.buildings);
    const drawn = sunRoofsAt(design, design.roofs, FACTS, 16.9, null, grids);
    expect(drawn?.scene.levels[0]?.topM).toBeCloseTo(topM, 5);
  });

  it('a thing on a roof casts at its roof’s straight-down place, moved with it', () => {
    const tank = {
      id: 't',
      kind: 'water_tank',
      at: { east: 8, north: 6 },
      turnDeg: 0,
      on: roof.id,
      width: { metres: 1, setBy: 'system' as const },
      depth: { metres: 1, setBy: 'system' as const },
      height: { metres: 1.5, setBy: 'system' as const },
    };
    const withTank = { ...design, objects: [tank] } as StudioDocument;
    const straight = [
      { ...roof, corners: roof.corners.map((c) => ({ east: c.east + 3, north: c.north })) },
    ];
    const drawn = sunRoofsAt(withTank, straight, FACTS, 16.9, null);
    const solid = drawn?.scene.prisms.find((prism) => prism.roof === -1);
    const east = (solid?.outer ?? []).map((c) => c.east);
    expect((Math.min(...east) + Math.max(...east)) / 2).toBeCloseTo(11);
  });
});
