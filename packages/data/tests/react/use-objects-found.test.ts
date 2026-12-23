// @vitest-environment happy-dom

import type { SiteDataWire, StudioDocumentWire } from '@raylinea/contracts';
import { gridToWire } from '@raylinea/domain/studio-kernel';
import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { box, opened } from './lidar-origin';
import { stored } from './studio-document-origin';
import { origin } from './studio-origin';

/**
 * The found things through the studio's own hook (chunk 4), on a scan of a 9 m house
 * with a stair room on its roof and a tank beside it: what the finder offers, and what each answer
 * does to the design.
 */
const HOUSE = box(3, 2, 13, 10);
/** The stair room the scan shows on the roof: 3 m square, 2.8 m over the deck. */
const ROOM = box(6, 5, 9, 8);
/** A tank on the roof: 1 m square, 1.53 m over the deck. */
const TANK = box(10.5, 3.5, 11.5, 4.5);
/**
 * Something low on the stair room, 0.45 m over its top: under what the finder offers by itself,
 * over what a tap names.
 */
const ROOM_TANK = box(7, 6, 8, 7);
/** A neighbour west of the house, 8 m tall on ground 2 m up a slope. */
const NEIGHBOUR = box(-12, -6, -4, 6);
const DECK_M = 9;

const inside = (east: number, north: number, [sw, , ne]: { east: number; north: number }[]) =>
  sw !== undefined &&
  ne !== undefined &&
  east > sw.east &&
  east < ne.east &&
  north > sw.north &&
  north < ne.north;

/** What the scan shows at a point: the stair room or the tank on the deck, the house, the neighbour. */
function heightOn(east: number, north: number, roomTank: boolean): number {
  if (roomTank && inside(east, north, ROOM_TANK)) return DECK_M + 2.8 + 0.45;
  if (inside(east, north, ROOM)) return DECK_M + 2.8;
  if (inside(east, north, TANK)) return DECK_M + 1.53;
  if (inside(east, north, HOUSE)) return DECK_M;
  return inside(east, north, NEIGHBOUR) ? 10 : 0;
}

/** The scan: the house, the stair room and the tank on it, flat ground round them. */
function scan(roomTank = false): SiteDataWire {
  const size = 40;
  const stepM = 0.25;
  const cols = size / stepM;
  const heights = new Float32Array(cols * cols);
  for (let row = 0; row < cols; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const east = -size / 2 + (col + 0.5) * stepM;
      const north = -size / 2 + (row + 0.5) * stepM;
      heights[row * cols + col] = heightOn(east, north, roomTank);
    }
  }
  const grid = gridToWire({ west: -size / 2, south: -size / 2, stepM, cols, rows: cols, heights });
  return {
    source: 'google_solar',
    quality: 'base',
    dataOn: '2025-10-17',
    areas: [{ grid, surround: grid }],
    buildings: [
      { outline: HOUSE, groundM: 0, heightM: null, floorsAbove: null },
      { outline: NEIGHBOUR, groundM: 2, heightM: 8, floorsAbove: null },
    ],
    eaves: [],
    faces: [],
    straightDown: null,
    farHorizon: null,
    timeZone: 'Asia/Kolkata',
    credits: ['google_solar'],
    gaps: [],
  };
}

/** The roof drawn on the house, its height the person's. */
const ROOF: StudioDocumentWire['roofs'][number] = {
  id: '01a50000-0000-7000-8000-000000000961',
  corners: HOUSE,
  edges: ['traced', 'traced', 'traced', 'traced'],
  tracedOn: 'sky',
  height: { metres: DECK_M, setBy: 'person' },
};
/** A tap straight down on a point of the plan. */
const down = (east: number, north: number) => () => ({ east, north });

async function inTheStep(roof = ROOF) {
  // The finder reads the sun at the site's pin.
  origin.site = { ...origin.site, pin: { latitude: 18.52, longitude: 73.86 } };
  const view = await opened(true, scan(), undefined, roof);
  act(() => view.result.current.objects.moves.open());
  await waitFor(() => expect(view.result.current.objects.note?.kind).toBe('found'));
  return view;
}

describe('a found stair room', () => {
  it('Go to Roof opens the Roof step drawing its outline, one Close shape from a roof', async () => {
    const view = await inTheStep();
    act(() => {
      view.result.current.objects.moves.tapAt(down(7.5, 6.5));
    });
    expect(view.result.current.objects.picked?.roofPart).toBe(true);
    expect(view.result.current.objects.note?.kind).toBe('roof_part');
    act(() => view.result.current.objects.moves.toRoof());
    expect(view.result.current.objects.here).toBe(false);
    const step = view.result.current.roofStep;
    expect(step.kind).toBe('drawing');
    if (step.kind !== 'drawing') return;
    expect(step.corners).toHaveLength(4);
    expect(step.corners[0]?.east).toBeCloseTo(6, 0);
    expect(step.corners[2]?.north).toBeCloseTo(8, 0);
  });

  it('its + tile starts drawing in the Roof step', async () => {
    const view = await inTheStep();
    act(() => view.result.current.objects.moves.openKinds());
    act(() => view.result.current.objects.moves.pickKind('stair_room'));
    expect(view.result.current.objects.here).toBe(false);
    const step = view.result.current.roofStep;
    expect(step.kind === 'drawing' && step.corners).toEqual([]);
  });
});

describe('where the finder reads', () => {
  it('a roof drawn leaning on the picture is read at its straight-down place, its finds moved back onto it', async () => {
    // On the sky picture the roof stands 3 m west of the house the scan sees; straight down, on it.
    const leaning = { ...ROOF, corners: box(0, 2, 10, 10) };
    stored.document = {
      ...stored.document,
      shiftBy: { straight_down: { [ROOF.id]: { east: 3, north: 0 } } },
      truePlaceBy: { [ROOF.id]: 'person' },
    };
    const view = await inTheStep(leaning);
    const room = view.result.current.objectsDrawn.shown.find(
      (thing) => thing.kind === 'stair_room',
    );
    const tank = view.result.current.objectsDrawn.shown.find(
      (thing) => thing.kind === 'water_tank',
    );
    // Found on the scan at (7.5, 6.5) and (11, 4); shown 3 m west, with the roof on screen.
    expect(room?.at.east).toBeCloseTo(4.5, 0);
    expect(room?.at.north).toBeCloseTo(6.5, 0);
    expect(tank?.at.east).toBeCloseTo(8, 0);
  });

  it('a found neighbour added stands on its scan ground, never on the datum', async () => {
    const view = await inTheStep();
    act(() => view.result.current.objects.moves.addAll());
    await waitFor(() =>
      expect(stored.saves.at(-1)?.objects?.some((thing) => thing.kind === 'neighbour')).toBe(true),
    );
    const block = view.result.current.objectsDrawn.shown.find(
      (thing) => thing.kind === 'neighbour',
    );
    expect(block?.footM).toBeCloseTo(2);
  });
});

describe('answering the finds', () => {
  it('Check one by one says which thing, of how many, and how tall it is, to a tenth', async () => {
    const view = await inTheStep();
    const offered = view.result.current.objectsDrawn.shown.filter((t) => t.id.startsWith('found:'));
    act(() => view.result.current.objects.moves.checkOneByOne());
    const first = view.result.current.objects;
    const thing = offered.find((each) => each.id === first.picked?.id);
    expect(first.note).toMatchObject({ kind: 'checking', at: 1, of: offered.length });
    expect(first.note).toMatchObject({ what: thing?.kind });
    // On to the tank, 1.53 m over the deck: it reads 1.5 m.
    let removed = 0;
    for (let i = 0; i < offered.length; i += 1) {
      if (view.result.current.objects.picked?.kind === 'water_tank') break;
      act(() => view.result.current.objects.moves.removeFound());
      removed += 1;
    }
    const tank = view.result.current.objects.note;
    expect(tank).toMatchObject({ kind: 'checking', what: 'water_tank', heightM: 1.5 });
    // Each answer is saved before the test ends, so none lands on the next one's origin.
    await waitFor(() => expect(stored.saves.at(-1)?.objectsSettled ?? []).toHaveLength(removed));
  });

  it('Change kind on the found tank asks where it stands, and keeps it at its scan size', async () => {
    const view = await inTheStep();
    act(() => view.result.current.objects.moves.checkOneByOne());
    let removed = 0;
    while (view.result.current.objects.picked?.kind !== 'water_tank' && removed < 10) {
      act(() => view.result.current.objects.moves.removeFound());
      removed += 1;
    }
    act(() => view.result.current.objects.moves.changeKind());
    act(() => view.result.current.objects.moves.chooseKind('water_tank'));
    expect(view.result.current.objects.state.types).toBe('water_tank');
    expect(view.result.current.objects.picked?.found).toBe(true);
    act(() => view.result.current.objects.moves.chooseKind('water_tank_stand'));
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(1));
    const kept = stored.saves.at(-1)?.objects?.[0];
    expect(kept?.kind).toBe('water_tank_stand');
    expect(kept?.found).toBeDefined();
    expect(kept?.height.metres).toBeCloseTo(1.53, 1);
    expect(kept?.height.tier).toBe('derived');
  });

  it('Add all makes every find real in one save, and one Undo takes them all back', async () => {
    const view = await inTheStep();
    const offered = view.result.current.objectsDrawn.shown.filter(
      (thing) => thing.id.startsWith('found:') && thing.kind !== 'stair_room',
    ).length;
    expect(offered).toBeGreaterThan(1);
    const saves = stored.saves.length;
    act(() => view.result.current.objects.moves.addAll());
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(offered));
    expect(stored.saves).toHaveLength(saves + 1);
    act(() => view.result.current.moves.undo());
    expect(view.result.current.document?.objects ?? []).toHaveLength(0);
  });

  it('a find removed never comes back: not when the step opens again, nor when the design is read again', async () => {
    const view = await inTheStep();
    // The tank on the roof, still glass: picked, then removed.
    act(() => {
      view.result.current.objects.moves.tapAt(down(11, 4));
    });
    expect(view.result.current.objects.picked?.kind).toBe('water_tank');
    act(() => view.result.current.objects.moves.removeFound());
    await waitFor(() => expect(stored.saves.at(-1)?.objectsSettled).toHaveLength(1));
    const tanks = () =>
      view.result.current.objectsDrawn.shown.filter((thing) => thing.kind === 'water_tank');
    expect(tanks()).toHaveLength(0);
    act(() => view.result.current.objects.moves.leave());
    act(() => view.result.current.objects.moves.open());
    expect(tanks()).toHaveLength(0);
    // Read again from the save: the answer is kept with the design.
    const again = await inTheStep();
    expect(
      again.result.current.objectsDrawn.shown.filter((thing) => thing.kind === 'water_tank'),
    ).toHaveLength(0);
    expect(again.result.current.objectsDrawn.shown.some((t) => t.kind === 'stair_room')).toBe(true);
  });
});

describe('a tap on a stair room drawn over its roof', () => {
  it('reads the scan at the stair room’s own straight-down place, not the roof’s under it', async () => {
    // On the picture the stair room is drawn 3 m west of where the scan sees it; the roof under
    // it stands where the scan sees it. A tap on the stair room names what stands low on it.
    const room = {
      ...ROOF,
      id: '01a50000-0000-7000-8000-000000000962',
      corners: box(3, 5, 6, 8),
      height: { metres: 2.8, setBy: 'person' as const },
      kind: { is: 'stair_room', setBy: 'person' as const },
      on: ROOF.id,
    };
    stored.document = {
      ...stored.document,
      shiftBy: { straight_down: { [room.id]: { east: 3, north: 0 } } },
      truePlaceBy: { [ROOF.id]: 'person', [room.id]: 'person' },
    };
    origin.site = { ...origin.site, pin: { latitude: 18.52, longitude: 73.86 } };
    const view = await opened(true, scan(true), undefined, ROOF, [room]);
    act(() => view.result.current.objects.moves.open());
    await waitFor(() => expect(view.result.current.objects.note).not.toBeNull());
    act(() => view.result.current.objects.moves.closeNote());
    act(() => {
      view.result.current.objects.moves.tapAt(down(4.5, 6.5));
    });
    expect(view.result.current.objects.note?.kind).toBe('bump');
    expect(view.result.current.objects.picked?.height.metres).toBeCloseTo(0.45, 1);
  });

  it('a found thing turned to cast no shadow cuts the scan’s shade in the Objects step only', async () => {
    const view = await inTheStep();
    act(() => view.result.current.objects.moves.addAll());
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.length ?? 0).toBeGreaterThan(0));
    const found = stored.saves.at(-1)?.objects?.find((thing) => thing.found !== undefined);
    if (found === undefined) throw new Error('a found thing kept');
    act(() => view.result.current.objects.moves.pick(found.id));
    act(() => view.result.current.objects.moves.switchTo('castsShadow', false));
    await waitFor(() =>
      expect(view.result.current.objectsDrawn.shadeCuts.length).toBeGreaterThan(0),
    );
    // Back in the Roof step the scan's shade is as it was; the Objects step cuts it again.
    act(() => view.result.current.objects.moves.leave());
    expect(view.result.current.objectsDrawn.shadeCuts).toHaveLength(0);
    act(() => view.result.current.objects.moves.open());
    expect(view.result.current.objectsDrawn.shadeCuts.length).toBeGreaterThan(0);
  });
});
