// @vitest-environment happy-dom

import { REQUEST_BODY_MAX_BYTES, type StudioDocumentWire } from '@raylinea/contracts';
import { IN_FORMATS, objectOfKind } from '@raylinea/domain';
import { act, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useStudioScreen } from '../../src/react/use-studio-screen';
import { stored } from './studio-document-origin';
import { aDesign, DESIGNS_ROLE, designId, mountedOver, origin } from './studio-origin';

/**
 * The size guard through the studio's own hook: in the Objects step, on a design
 * filled to within a few things of the api's size limit, a change past it is refused and the step
 * says the design is full. The Roof step's changes take the same path (`studio-change-full.test.ts`).
 */
type Roof = StudioDocumentWire['roofs'][number];

/** A side's own record, as long as the wire takes: a long end name and who set each value. */
const SIDE = {
  parapet: false,
  end: 'e'.repeat(40),
  tier: 'estimated',
  low: 'person',
  glass: 'person',
  stairsBy: 'person',
  stairsAt: 1234.56,
} as const;

/** A round roof of `count` corners, 5 m across, its middle `index` places along a row. */
function roundRoof(index: number, count: number): Roof {
  const corners = Array.from({ length: count }, (_, i) => {
    const a = (2 * Math.PI * i) / count;
    return {
      east: Math.round((index * 12 + 2.5 * Math.cos(a) - 1987.65) * 100) / 100,
      north: Math.round((2.5 * Math.sin(a) - 1987.65) * 100) / 100,
    };
  });
  return {
    id: `01a50000-0000-7000-8000-${index.toString(16).padStart(12, '0')}`,
    corners,
    edges: corners.map(() => 'measured' as const),
    sides: corners.map(() => SIDE),
    tracedOn: 'sky',
    height: null,
  };
}

/** The bytes a save of this document takes, beside the room the save keeps for itself. */
const bytesOf = (document: StudioDocumentWire) =>
  new TextEncoder().encode(JSON.stringify(document)).length + 256;

/** A thing on the ground, far from the roofs. */
const thing = (i: number) => ({
  ...objectOfKind(`01a50000-0000-7000-9000-${i.toString(16).padStart(12, '0')}`, 'water_tank', {
    at: { east: 100 + (i % 20) * 3, north: 100 + Math.floor(i / 20) * 3 },
    on: null,
  }),
});

/**
 * A design read at the corners' cap — 49 round roofs of 100 corners and one of 20 — filled with
 * things on the ground until the save is within 1.5 to 2.5 kB of the api's limit: room for a few
 * more things, never for many.
 */
function fullDesign(): StudioDocumentWire {
  const roofs = [...Array.from({ length: 49 }, (_, i) => roundRoof(i, 100)), roundRoof(49, 20)];
  const objects: StudioDocumentWire['objects'] = [];
  const document = { ...stored.document, roofs, objects };
  while (bytesOf(document) < REQUEST_BODY_MAX_BYTES - 2500) {
    (objects as unknown[]).push(thing(objects?.length ?? 0));
  }
  return document;
}

/** How long a full design may take to open, and each test with it. */
const OPEN_MS = 30_000;
const TEST_MS = 90_000;

async function openedFull() {
  origin.roles = [DESIGNS_ROLE];
  origin.designs = [aDesign(1)];
  stored.document = fullDesign();
  const view = mountedOver(() => useStudioScreen(designId(1), IN_FORMATS));
  // A design this big takes a few seconds to read on a slow machine.
  await waitFor(() => expect(view.result.current.editing.kind).toBe('editor'), {
    timeout: OPEN_MS,
  });
  return view;
}

describe('a full design', { timeout: TEST_MS }, () => {
  it('in the Objects step a copy that would pass the limit is refused, with the step’s own note', async () => {
    const view = await openedFull();
    act(() => view.result.current.objects.moves.open());
    const things = view.result.current.objects.count;
    act(() =>
      view.result.current.objects.moves.pick(view.result.current.objects.list[0]?.id ?? null),
    );
    for (let i = 0; i < 20 && !view.result.current.designFull; i += 1) {
      act(() => view.result.current.objects.moves.copy());
    }
    expect(view.result.current.designFull).toBe(true);
    expect(view.result.current.objects.note?.kind).toBe('full');
    // Some copies were kept before the design was full; the one refused was not.
    const kept = view.result.current.objects.count - things;
    expect(kept).toBeGreaterThan(0);
    await waitFor(() => expect(stored.saves.at(-1)?.objects?.length).toBe(things + kept), {
      timeout: OPEN_MS,
    });
  });
});
