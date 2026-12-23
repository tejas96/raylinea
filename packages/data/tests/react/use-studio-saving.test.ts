// @vitest-environment happy-dom

import type { StudioDocumentWire } from '@raylinea/contracts';
import { IN_FORMATS } from '@raylinea/domain';
import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useStudioScreen } from '../../src/react/use-studio-screen';
import { answerSaves, savesWaiting, stored } from './studio-document-origin';
import { aDesign, designId, mountedOver, origin } from './studio-origin';

/**
 * Saving never loses work silently: a save in flight is unsent work for the leave
 * ask; a failed first ask for the turn to edit is asked again soon; and a studio closed with a save
 * that did not land hands the turn back.
 */
const RECTANGLE: StudioDocumentWire['roofs'][number] = {
  id: '01a50000-0000-7000-8000-000000000931',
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

async function opened() {
  origin.designs = [aDesign(1)];
  stored.document = { ...stored.document, roofs: [RECTANGLE] };
  const view = mountedOver(() => useStudioScreen(designId(1), IN_FORMATS));
  await waitFor(() => expect(view.result.current.editing.kind).toBe('editor'), { timeout: 4000 });
  return view;
}

function heightKept(view: Awaited<ReturnType<typeof opened>>) {
  act(() => view.result.current.moves.see('3d'));
  act(() => view.result.current.moves.openRoof(0));
  act(() => view.result.current.moves.slideHeight(4.5));
  act(() => view.result.current.moves.keepHeight());
}

describe('whose place each roof is, read one release before it is written (A11)', () => {
  it('a design that records it is saved with it as found', async () => {
    stored.document = { ...stored.document, truePlaceBy: { [RECTANGLE.id]: 'person' } };
    const view = await opened();
    heightKept(view);
    await waitFor(() => expect(stored.saves).toHaveLength(1));
    expect(stored.saves[0]?.truePlaceBy).toEqual({ [RECTANGLE.id]: 'person' });
  });
});

describe('what stands on and round the roof, read one release before it is written', () => {
  const THING = {
    id: '01a50000-0000-7000-8000-000000000932',
    kind: 'water_tank',
    at: { east: 2.5, north: 1.25 },
    turnDeg: 0,
    on: RECTANGLE.id,
    width: { metres: 1.16, setBy: 'system', tier: 'assumed' },
    depth: { metres: 1.31, setBy: 'system', tier: 'assumed' },
    height: { metres: 1.54, setBy: 'system', tier: 'derived' },
  } as const;

  it('a design that holds things is saved with them, kept to the centimetre', async () => {
    const off = { ...THING, at: { east: 2.504, north: 1.2549 } };
    stored.document = { ...stored.document, objects: [off], objectsSettled: ['tank:2.5:1.25'] };
    const view = await opened();
    heightKept(view);
    await waitFor(() => expect(stored.saves).toHaveLength(1));
    expect(stored.saves[0]?.objects).toEqual([THING]);
    expect(stored.saves[0]?.objectsSettled).toEqual(['tank:2.5:1.25']);
  });

  it('a design with none is saved with no objects, so a reader from before them still reads it', async () => {
    const view = await opened();
    heightKept(view);
    await waitFor(() => expect(stored.saves).toHaveLength(1));
    expect(stored.saves[0]).not.toHaveProperty('objects');
    expect(stored.saves[0]).not.toHaveProperty('objectsSettled');
  });
});

describe('saving never loses work silently', () => {
  it('counts a save in flight as unsent, until it lands', async () => {
    stored.savesHeld = true;
    const view = await opened();
    heightKept(view);
    await waitFor(() => expect(view.result.current.saving.kind).toBe('saving'));
    expect(view.result.current.unsent).toBe(true);
    await waitFor(() => expect(savesWaiting()).toBe(1));
    answerSaves();
    await waitFor(() => expect(view.result.current.saving.kind).toBe('saved'));
    expect(view.result.current.unsent).toBe(false);
  });

  it('asks again for the turn to edit soon after the first ask fails', async () => {
    stored.turnFailsFirst = 1;
    const view = await opened();
    expect(view.result.current.editing.kind).toBe('editor');
    expect(stored.turnAsks.filter((method) => method !== 'DELETE')).toHaveLength(2);
  }, 8000);

  it('hands the turn back when the studio closes with a save that did not land', async () => {
    stored.savesFail = true;
    const view = await opened();
    heightKept(view);
    await waitFor(() => expect(view.result.current.saving.kind).toBe('failed'));
    const before = stored.turnAsks.length;
    view.unmount();
    await waitFor(() => expect(stored.turnAsks.slice(before)).toContain('DELETE'), {
      timeout: 4000,
    });
  }, 8000);
});
