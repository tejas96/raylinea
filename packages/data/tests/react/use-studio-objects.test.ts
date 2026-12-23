// @vitest-environment happy-dom

import type { StudioDocumentWire } from '@raylinea/contracts';
import { IN_FORMATS } from '@raylinea/domain';
import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useStudioScreen } from '../../src/react/use-studio-screen';
import { stored } from './studio-document-origin';
import {
  aDesign,
  DESIGNS_ROLE,
  designId,
  mountedOver,
  origin,
  READS_ONLY_ROLE,
  SANGLI,
} from './studio-origin';

/**
 * The Objects step through the studio's own hook: it opens once a roof stands, a
 * tank is three taps and one save, one Undo takes it back, a roof deleted takes its things with
 * it in the same step, and a person who may only view places nothing.
 */
const ROOF: StudioDocumentWire['roofs'][number] = {
  id: '01a50000-0000-7000-8000-000000000941',
  corners: [
    { east: 0, north: 0 },
    { east: 10, north: 0 },
    { east: 10, north: 8 },
    { east: 0, north: 8 },
  ],
  edges: ['traced', 'traced', 'traced', 'traced'],
  tracedOn: 'sky',
  height: null,
};
/** A tap straight down on a point of the plan. */
const down = (east: number, north: number) => () => ({ east, north });

async function opened(editor = true) {
  origin.roles = [editor ? DESIGNS_ROLE : READS_ONLY_ROLE];
  origin.designs = [aDesign(1)];
  stored.document = { ...stored.document, roofs: [ROOF], objects: [] };
  const view = mountedOver(() => useStudioScreen(designId(1), IN_FORMATS));
  await waitFor(() => expect(view.result.current.document?.roofs).toHaveLength(1));
  if (editor) await waitFor(() => expect(view.result.current.editing.kind).toBe('editor'));
  act(() => view.result.current.objects.moves.open());
  return view;
}

describe('the Objects step', () => {
  it('opens in 3D, in hand on the rail, after the roof', async () => {
    const view = await opened();
    expect(view.result.current.objects.here).toBe(true);
    expect(view.result.current.view).toBe('3d');
    expect(view.result.current.rail.find((place) => place.here)?.step).toBe('objects');
  });

  it('a tank is three taps — +, the kind, the place — and one save, standing on the roof', async () => {
    const view = await opened();
    act(() => view.result.current.objects.moves.openKinds());
    act(() => view.result.current.objects.moves.pickKind('water_tank'));
    act(() => {
      view.result.current.objects.moves.tapAt(down(4, 3));
    });
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(1));
    const tank = stored.saves.at(-1)?.objects?.[0];
    expect(tank?.kind).toBe('water_tank');
    expect(tank?.on).toBe(ROOF.id);
    expect(tank?.at).toEqual({ east: 4, north: 3 });
    expect(tank?.height.tier).toBe('assumed');
    expect(view.result.current.objects.picked?.kind).toBe('water_tank');
  });

  it('+ then Water tank asks where it stands; Back goes to the kinds; a type then a tap places it', async () => {
    const view = await opened();
    act(() => view.result.current.objects.moves.openKinds());
    expect(view.result.current.objects.kinds.filter((k) => k.startsWith('water_tank'))).toEqual([
      'water_tank',
    ]);
    act(() => view.result.current.objects.moves.chooseKind('water_tank'));
    expect(view.result.current.objects.state.types).toBe('water_tank');
    expect(view.result.current.objects.kinds).toEqual([
      'water_tank',
      'water_tank_stand',
      'water_tank_rcc',
    ]);
    act(() => view.result.current.objects.moves.backToKinds());
    expect(view.result.current.objects.state.types).toBeNull();
    expect(view.result.current.objects.kinds).toContain('dish');
    act(() => view.result.current.objects.moves.chooseKind('water_tank'));
    act(() => view.result.current.objects.moves.chooseKind('water_tank_stand'));
    expect(view.result.current.objects.state.job).toEqual({
      kind: 'placing',
      what: 'water_tank_stand',
    });
    act(() => {
      view.result.current.objects.moves.tapAt(down(4, 3));
    });
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(1));
    expect(stored.saves.at(-1)?.objects?.[0]?.kind).toBe('water_tank_stand');
  });

  it('Stands on swaps the picked tank’s type where it stands, one Undo step', async () => {
    const view = await opened();
    act(() => view.result.current.objects.moves.pickKind('water_tank'));
    act(() => {
      view.result.current.objects.moves.tapAt(down(4, 3));
    });
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(1));
    expect(view.result.current.objects.picked?.types).toEqual([
      'water_tank',
      'water_tank_stand',
      'water_tank_rcc',
    ]);
    act(() => view.result.current.objects.moves.setType('water_tank_rcc'));
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.[0]?.kind).toBe('water_tank_rcc'));
    expect(stored.saves.at(-1)?.objects?.[0]?.at).toEqual({ east: 4, north: 3 });
    expect(view.result.current.objects.picked?.kind).toBe('water_tank_rcc');
    act(() => view.result.current.moves.undo());
    expect(view.result.current.document?.objects?.[0]?.kind).toBe('water_tank');
    // A thing with no types has no Stands on.
    act(() => view.result.current.objects.moves.pickKind('dish'));
    act(() => {
      view.result.current.objects.moves.tapAt(down(6, 5));
    });
    await waitFor(() => expect(view.result.current.objects.picked?.kind).toBe('dish'));
    expect(view.result.current.objects.picked?.types).toBeNull();
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(2));
  });

  it('one Undo takes the thing back, and Redo brings it again', async () => {
    const view = await opened();
    const before = view.result.current.objects.count;
    act(() => view.result.current.objects.moves.pickKind('dish'));
    act(() => {
      view.result.current.objects.moves.tapAt(down(2, 2));
    });
    await waitFor(() => expect(view.result.current.objects.count).toBe(before + 1));
    act(() => view.result.current.moves.undo());
    expect(view.result.current.objects.count).toBe(before);
    expect(view.result.current.objects.picked).toBeNull();
    act(() => view.result.current.moves.redo());
    expect(view.result.current.objects.count).toBe(before + 1);
  });

  it('a roof deleted takes its things with it, and one Undo brings both back', async () => {
    const view = await opened();
    const before = view.result.current.objects.count;
    act(() => view.result.current.objects.moves.pickKind('ac_unit'));
    act(() => {
      view.result.current.objects.moves.tapAt(down(5, 5));
    });
    await waitFor(() => expect(view.result.current.objects.count).toBe(before + 1));
    act(() => view.result.current.objects.moves.leave());
    act(() => view.result.current.moves.deleteRoofAt(0));
    await waitFor(() => expect(view.result.current.document?.roofs).toHaveLength(0));
    expect(view.result.current.document?.objects ?? []).toHaveLength(0);
    act(() => view.result.current.moves.undo());
    expect(view.result.current.document?.roofs).toHaveLength(1);
    expect(view.result.current.document?.objects).toHaveLength(before + 1);
  });

  it('a person who may only view sees the step and places nothing', async () => {
    const view = await opened(false);
    expect(view.result.current.objects.here).toBe(true);
    const before = view.result.current.objects.count;
    act(() => view.result.current.objects.moves.pickKind('water_tank'));
    act(() => {
      view.result.current.objects.moves.tapAt(down(4, 3));
    });
    expect(view.result.current.objects.count).toBe(before);
    expect(stored.saves.filter((save) => (save.objects?.length ?? 0) > before)).toHaveLength(0);
  });

  it('the picked tree is drawn whole, though six trees nearer the roof come first', async () => {
    const view = await opened();
    for (let i = 0; i < 7; i += 1) {
      act(() => view.result.current.objects.moves.pickKind('tree'));
      act(() => {
        view.result.current.objects.moves.tapAt(down(-5 - i * 6, -5));
      });
    }
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(7));
    act(() => view.result.current.objects.moves.pick(null));
    const trees = () => view.result.current.objectsDrawn.shown.filter((t) => t.kind === 'tree');
    const farthest = [...trees()].sort((a, b) => a.at.east - b.at.east)[0];
    expect(farthest?.drawn).toBe('shade');
    act(() => view.result.current.objects.moves.pick(farthest?.id ?? null));
    expect(trees().find((t) => t.id === farthest?.id)?.drawn).toBe('lod0');
    expect(trees().filter((t) => t.drawn === 'shade')).toHaveLength(1);
  });

  it('with the Sun open, a thing on the ground takes the roof’s sun only where it stands over the roof', async () => {
    origin.site = { ...origin.site, pin: SANGLI.pin };
    const view = await opened();
    act(() => view.result.current.moves.openSun());
    const at = (kind: 'tree' | 'bush', east: number) => {
      act(() => view.result.current.objects.moves.pickKind(kind));
      act(() => {
        view.result.current.objects.moves.tapAt(down(east, -2));
      });
    };
    // South of the roof, where the sun stands most of the year: a tree over the roof's top.
    at('tree', 5);
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(1));
    const taken = view.result.current.objects.sunShare ?? 0;
    expect(taken).toBeGreaterThan(0);
    // Casts shadow off (frame 15): the same share is what the roof gains; the picked thing says
    // it is off, which picks the label's words (`objects-bar-note.tsx`, proven on the running app).
    act(() => view.result.current.objects.moves.switchTo('castsShadow', false));
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.[0]?.castsShadow?.on).toBe(false));
    expect(view.result.current.objects.picked?.castsShadow).toBe(false);
    expect(view.result.current.objects.sunShare).toBeCloseTo(taken, 9);
    // A bush lower than the roof's top takes none.
    at('bush', 2);
    await waitFor(() => expect(stored.saves.at(-1)?.objects).toHaveLength(2));
    expect(view.result.current.objects.sunShare).toBe(0);
  });
});
