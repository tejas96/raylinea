import { REQUEST_BODY_MAX_BYTES } from '@raylinea/contracts';
import {
  EMPTY_STUDIO_DOCUMENT,
  type History,
  historyAfter,
  historyOf,
  type Roof,
  type StudioDocument,
} from '@raylinea/domain';
import { describe, expect, it } from 'vitest';
import { changeOf } from '../../src/react/studio-views';

/**
 * The size guard on the studio's one change path: every person's change — a roof
 * drawn or copied in the Roof step as a thing added in the Objects step — is refused when its save
 * would pass the api's size limit, and the studio is told the design is full; a change that fits
 * is kept and the note goes.
 */
function roofOf(index: number): Roof {
  const corners = Array.from({ length: 100 }, (_, i) => {
    const a = (2 * Math.PI * i) / 100;
    return {
      east: Math.round((index * 12 + 2.5 * Math.cos(a) - 987.65) * 100) / 100,
      north: Math.round((2.5 * Math.sin(a) - 987.65) * 100) / 100,
    };
  });
  return {
    id: `01a50000-0000-7000-8000-${index.toString(16).padStart(12, '0')}`,
    corners,
    edges: corners.map(() => 'measured'),
    tracedOn: 'sky',
    height: null,
  };
}

const withRoofs = (count: number): StudioDocument => ({
  ...EMPTY_STUDIO_DOCUMENT,
  roofs: Array.from({ length: count }, (_, i) => roofOf(i)),
});
const bytesOf = (document: StudioDocument) =>
  new TextEncoder().encode(JSON.stringify(document)).length;

/** The most roofs a save holds under the limit, with the room a save keeps for itself. */
function mostThatFit(): number {
  let count = 0;
  while (bytesOf(withRoofs(count + 1)) + 256 <= REQUEST_BODY_MAX_BYTES) count += 1;
  return count;
}

function changing() {
  const most = mostThatFit();
  const latest: { current: History<StudioDocument> | null } = {
    current: historyOf(withRoofs(most)),
  };
  const kept: History<StudioDocument>[] = [];
  const put: StudioDocument[] = [];
  const told: boolean[] = [];
  const change = changeOf(
    true,
    latest,
    (next) => kept.push(next),
    { put: (document) => put.push(document) },
    (full) => told.push(full),
  );
  return { most, latest, kept, put, told, change };
}

describe('changeOf on a full design', () => {
  it('a roof more, past the limit, is refused: not shown, not saved, and the design is full', () => {
    const { most, latest, kept, put, told, change } = changing();
    const now = latest.current as History<StudioDocument>;
    const next = historyAfter(now, withRoofs(most + 1));
    expect(change(next)).toBe(false);
    expect(kept).toEqual([]);
    expect(put).toEqual([]);
    expect(told).toEqual([true]);
  });

  it('a roof less is kept and saved, and the design is no longer full', () => {
    const { most, latest, kept, put, told, change } = changing();
    const now = latest.current as History<StudioDocument>;
    expect(change(historyAfter(now, withRoofs(most - 1)))).toBe(true);
    expect(kept).toHaveLength(1);
    expect(put).toHaveLength(1);
    expect(told).toEqual([false]);
  });
});
