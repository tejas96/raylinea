import { describe, expect, it } from 'vitest';
import { REQUEST_BODY_MAX_BYTES, saveDocumentSchema, studioDocumentSchema } from '../src';
import {
  FULL_SIDE,
  fullRoof,
  ID,
  PERSON,
  ring,
  roofAt,
  SYSTEM,
  square,
  withRoofs,
} from './studio-document-support';

/**
 * What the studio stores on a roof, read one release before any studio writes
 * it: a design that carries the new fields reads back as sent, so a studio of this release saves
 * them as it found them; a design from before them carries none; a link in a ring is never stored;
 * and a link to a roof that is gone, or a side list that no longer matches, is kept and forgiven.
 */
const reads = (document: unknown) => studioDocumentSchema.safeParse(document).success;

describe('what part e stores on a roof, on the wire', () => {
  it('a roof with every new field reads back as sent, so a save keeps what it found', () => {
    const sent = { ...withRoofs(roofAt(1), fullRoof(2, 1)), stairsSkipped: true };
    expect(studioDocumentSchema.parse(sent)).toEqual(sent);
  });

  it('a design saved before part e reads with none of its fields', () => {
    const read = studioDocumentSchema.parse(withRoofs(roofAt(1)));
    expect(Object.keys(read)).not.toContain('stairsSkipped');
    expect(Object.keys(read.roofs[0] ?? {}).sort()).toEqual(
      ['corners', 'edges', 'height', 'id', 'tracedOn'].sort(),
    );
  });

  it.each([
    ['a kind a later studio adds', { kind: { is: 'carport', ...PERSON } }],
    [
      'a material a later studio adds',
      { material: { type: 'bamboo_mat', ...SYSTEM, confirmed: false } },
    ],
    ['a shape a later studio adds', { shape: { is: 'barrel_vault', ...SYSTEM } }],
    ['a colour a person picked', { colour: { swatch: 'blue', ...PERSON } }],
    ['a colour a later studio adds', { colour: { swatch: 'teal', ...PERSON } }],
  ])('%s is kept as it came', (_why, later) => {
    const sent = withRoofs({ ...roofAt(1), ...later });
    expect(studioDocumentSchema.parse(sent)).toEqual(sent);
  });

  it.each([
    ['a kind that is not a plain word', { kind: { is: 'Stair Room', ...PERSON } }],
    ['a kind with no setter', { kind: { is: 'hole' } }],
    [
      'a material with no word on whether it was confirmed',
      { material: { type: 'rcc', ...SYSTEM } },
    ],
    [
      'a typed material name past 60 letters',
      { material: { type: 'other', name: 'x'.repeat(61), ...PERSON, confirmed: true } },
    ],
    [
      'a value of a tier it does not know',
      { setback: { metres: 0.5, ...SYSTEM, tier: 'guessed' } },
    ],
    ['a setback below zero', { setback: { metres: -0.01, ...PERSON } }],
    ['a slope of 90°', { slope: { degrees: 90, ...PERSON } }],
    ['a side with a field it does not know', { sides: [{ gutter: true }, {}, {}, {}] }],
    ['a roof standing on itself', { on: ID(1) }],
    ['a roof that is part of itself', { partOf: ID(1) }],
    ['a colour with no setter', { colour: { swatch: 'blue' } }],
    ['a colour that is not a plain word', { colour: { swatch: 'Sky Blue', ...PERSON } }],
    [
      'a colour with a field it does not know',
      { colour: { swatch: 'blue', ...PERSON, hex: '#00f' } },
    ],
  ])('refuses %s', (_why, bad) => {
    expect(reads(withRoofs({ ...roofAt(1), ...bad }))).toBe(false);
  });

  it.each([
    ['a side list shorter than the corners', { sides: [{}, {}, {}] }],
    ['a side list longer than the corners', { sides: [{}, {}, {}, {}, {}] }],
    ['a roof standing on a roof the design no longer holds', { on: ID(9) }],
    ['a roof that is part of a roof the design no longer holds', { partOf: ID(9) }],
  ])('%s is kept as it came, never refused: a reader forgives it', (_why, loose) => {
    const sent = withRoofs({ ...roofAt(1), ...loose });
    expect(studioDocumentSchema.parse(sent)).toEqual(sent);
  });

  it.each([
    ['a parapet of 0.09 m', 0.09, false],
    ['a low band of 0.1 m', 0.1, true],
    ['a wall of 3 m', 3, true],
    ['a wall of 3.01 m', 3.01, false],
  ])('%s reads: %s', (_why, metres, ok) => {
    const parapet = { allRound: true, metres, ...PERSON };
    expect(reads(withRoofs({ ...roofAt(1), parapet }))).toBe(ok);
  });

  it.each([
    ['two roofs standing on each other', 'on'],
    ['two roofs each part of the other', 'partOf'],
  ] as const)('refuses %s', (_why, link) => {
    const ring = withRoofs({ ...roofAt(1), [link]: ID(2) }, { ...roofAt(2), [link]: ID(1) });
    expect(reads(ring)).toBe(false);
  });

  it('refuses a ring made of both links: a roof part of one that stands on it', () => {
    const ring = withRoofs({ ...roofAt(1), partOf: ID(2) }, { ...roofAt(2), on: ID(1) });
    expect(reads(ring)).toBe(false);
    // The same two with the links one way are a hole in the roof it stands... on nothing: they read.
    expect(reads(withRoofs(roofAt(1), { ...roofAt(2), on: ID(1), partOf: ID(1) }))).toBe(true);
  });

  it('refuses a ring of three, and reads the same three standing in a row', () => {
    const row = [roofAt(1), { ...roofAt(2), on: ID(1) }, { ...roofAt(3), on: ID(2) }];
    expect(reads(withRoofs(...row))).toBe(true);
    expect(reads(withRoofs({ ...roofAt(1), on: ID(3) }, row[1], row[2]))).toBe(false);
  });

  it.each([
    [200, true],
    [201, false],
  ])('a design of %s roofs reads: %s', (count, ok) => {
    const roofs = Array.from({ length: count }, (_, i) =>
      roofAt(i + 1, (i % 20) * 10, Math.floor(i / 20) * 10),
    );
    expect(reads(withRoofs(...roofs))).toBe(ok);
  });

  it.each([
    [5_000, true],
    [5_001, false],
  ])('a stored design of %s corners in all reads: %s', (corners, ok) => {
    // Every design a studio could store before part e — 50 roofs of 100 corners — still reads.
    const roofs = Array.from({ length: 49 }, (_, i) => ring(i + 1, 100, null));
    const last = ring(51, corners - 5_000 + 3, null);
    expect(reads(withRoofs(...roofs, ring(50, 97, null), last))).toBe(ok);
  });

  it('a design at every cap a studio writes to — 200 roofs, 2,000 corners, every roof and every side holding all it can, every roof shifted on two pictures — is a save the api reads', () => {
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
    const roofs = Array.from({ length: 200 }, (_, i) => ({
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
    // Every roof shifted on both pictures not on screen (RFC "Lines go with the picture").
    const shifts = Object.fromEntries(
      roofs.map(({ id }) => [id, { east: -1234.56, north: 789.01 }]),
    );
    const document = {
      ...withRoofs(first, ...roofs.slice(1)),
      linesOf: 'straight_down',
      shiftBy: { sky: shifts, own: shifts },
    };
    const body = { baseVersion: 0, opening: ID(0), document };
    expect(saveDocumentSchema.safeParse(body).success).toBe(true);
    expect(new TextEncoder().encode(JSON.stringify(body)).length).toBeLessThan(
      REQUEST_BODY_MAX_BYTES,
    );
  });
});

describe('a roof of any shape: its faces drawn by hand, read one release before any studio draws them', () => {
  const face = (west: number, lowSide = 0) => ({
    corners: square(west, 0, 4).slice(0, 3),
    slope: { degrees: 20, ...PERSON },
    lowSide,
  });
  const anyShape = (faces: unknown[]) => ({
    ...roofAt(1),
    shape: { is: 'any', ...PERSON, faces },
  });

  it('faces drawn by hand read back as sent, so a save keeps them', () => {
    const sent = withRoofs(anyShape([face(0), face(4, 2)]));
    expect(studioDocumentSchema.parse(sent)).toEqual(sent);
  });

  it.each([
    ['a face of two corners', [{ ...face(0), corners: square(0, 0, 4).slice(0, 2) }]],
    ['a low side past the face’s corners', [face(0, 64)]],
    ['a field a face does not hold', [{ ...face(0), colour: 'red' }]],
    ['more faces than a roof holds', Array.from({ length: 33 }, () => face(0))],
  ])('%s is refused', (_why, faces) => {
    expect(reads(withRoofs(anyShape(faces)))).toBe(false);
  });
});

describe('what a design’s flat roofs wear, on the wire', () => {
  it.each(['photo', 'material'])('“%s” reads back as sent', (flatRoofs) => {
    const sent = { ...withRoofs(roofAt(1)), flatRoofs };
    expect(studioDocumentSchema.parse(sent)).toEqual(sent);
  });

  it('a design saved before roof looks reads with none', () => {
    expect(Object.keys(studioDocumentSchema.parse(withRoofs(roofAt(1))))).not.toContain(
      'flatRoofs',
    );
  });

  it('refuses a wear it does not know', () => {
    expect(reads({ ...withRoofs(roofAt(1)), flatRoofs: 'satellite' })).toBe(false);
  });
});
