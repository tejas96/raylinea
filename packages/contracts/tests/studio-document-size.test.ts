import {
  OBJECT_FOUND_KEY_MAX,
  OBJECT_OUTLINE_CORNERS_MAX,
  OBJECT_OUTLINE_CORNERS_TOTAL_MAX,
  OBJECTS_MAX,
  OBJECTS_SETTLED_MAX,
} from '@raylinea/domain';
import { describe, expect, it } from 'vitest';
import { REQUEST_BODY_MAX_BYTES, saveDocumentSchema } from '../src';
import { FULL_SIDE, fullRoof, ID, ring, withRoofs } from './studio-document-support';

/**
 * The things' caps leave room for the roofs (review fix): 500 things holding all
 * they can beside 100 full roofs are a save under the api's size limit. Roofs at their own cap
 * leave too little room for 500 full things, so the studio also refuses a change whose save would
 * pass the limit (chunk 2).
 */
describe('a design at every cap', () => {
  it('500 things holding all they can, with every find answered, beside 100 roofs holding all they can, are a save the api reads', () => {
    const {
      corners: _c,
      edges: _e,
      sides: _s,
      id: _i,
      tracedOn: _t,
      height,
      shape,
      ...full
    } = fullRoof(2, 1);
    const roofs = Array.from({ length: 100 }, (_, i) => ({
      ...ring(i + 1, 10, FULL_SIDE),
      ...full,
      height,
      shape,
      material: { ...full.material, name: 'x'.repeat(60) },
      on: ID(i === 0 ? 2 : 1),
      partOf: ID(i === 0 ? 3 : 1),
    }));
    // Roof 1 cannot stand on a roof that stands on it: it stands on the ground here.
    const { on: _on, partOf: _part, ...first } = roofs[0] as (typeof roofs)[number];
    const sized = (metres: number) => ({ metres, setBy: 'person', tier: 'estimated' });
    const outline = Array.from({ length: OBJECT_OUTLINE_CORNERS_MAX }, (_, i) => ({
      east: -1999.99 + i,
      north: -1999.99,
    }));
    const outlined = Math.floor(OBJECT_OUTLINE_CORNERS_TOTAL_MAX / OBJECT_OUTLINE_CORNERS_MAX);
    const objects = Array.from({ length: OBJECTS_MAX }, (_, i) => ({
      id: ID(10_000 + i),
      kind: 'x'.repeat(40),
      at: { east: -1999.99, north: -1999.99 },
      turnDeg: -179.99,
      on: ID(1),
      width: sized(199.99),
      depth: sized(199.99),
      height: sized(149.99),
      keepClear: sized(19.99),
      castsShadow: { on: false, setBy: 'person' },
      blocksPanels: { on: false, setBy: 'person' },
      ...(i < outlined ? { outline } : {}),
      found: 'k'.repeat(OBJECT_FOUND_KEY_MAX),
    }));
    const objectsSettled = Array.from({ length: OBJECTS_SETTLED_MAX }, (_, i) =>
      String(i).padStart(OBJECT_FOUND_KEY_MAX, 'k'),
    );
    const document = {
      ...withRoofs(first, ...roofs.slice(1)),
      objects,
      objectsSettled,
    };
    const body = { baseVersion: 0, opening: ID(0), document };
    expect(saveDocumentSchema.safeParse(body).success).toBe(true);
    const bytes = new TextEncoder().encode(JSON.stringify(body)).length;
    expect(bytes).toBeLessThan(REQUEST_BODY_MAX_BYTES);
  });
});
