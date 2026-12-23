import { randomUUID } from 'node:crypto';
import { HttpStatus } from '@nestjs/common';
import {
  coordinateOf,
  EMPTY_STUDIO_DOCUMENT,
  FOUNDER_ROLE,
  type GroundPoint,
  roundPin,
} from '@raylinea/domain';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { skipWithoutDatabase } from '../support/fixture';
import {
  aDesign,
  aLead,
  aSite,
  aStaffedCompany,
  documentOf,
  openStudioWorld,
  type StudioWorld,
  saveSite,
} from './support';

/**
 * Lines traced on a roof and a round side's mark, on the wire (the pencil plan's 4.1
 * and 4.4, release 1): the faces a line cuts save in the record a roof keeps, so the saved design
 * is as before; the round mark is read one release before any studio writes it — it saves, reads
 * back whole and moves with a fixed pin; one that no longer fits its corners is kept as sent; a
 * malformed one is refused.
 */

const here = aStaffedCompany('Design Roof Lines EPC', { owner: [FOUNDER_ROLE] });

const PIN = aSite().pin;
/** The site's pin moved this far east, as it is stored: a pin fixed onto the right house. */
const FIX_M = 20;
const fixedPin = () => roundPin(coordinateOf(PIN, { east: FIX_M, north: 0 }));

const skip = skipWithoutDatabase(
  'DESIGN ROOF LINES PROOF',
  'That a roof cut by lines and a round side’s mark save, read back and move with a fixed pin is UNPROVEN on the wire in this run.',
);

describe.skipIf(skip)(
  'Lines and a round side on a roof, over HTTP against a migrated database',
  () => {
    let world: StudioWorld;
    const owner = () => world.as(here.members.owner);

    beforeAll(async () => {
      world = await openStudioWorld([here]);
    });

    afterAll(async () => {
      await world.close();
    });

    /** Each corner to the decimetre: a stored pin keeps six decimals, about 0.1 m. */
    const cornersOf = (corners: readonly GroundPoint[] | undefined) =>
      corners?.map((c) => ({ east: Math.round(c.east * 10), north: Math.round(c.north * 10) }));
    const WITH_ROOF = { ...EMPTY_STUDIO_DOCUMENT, picture: 'sky' };
    const PICTURE_SCALE = 1;

    /**
     * A roof cut by traced lines (the pencil plan's 4.1), with a round side's mark that
     * this release reads and the next writes (4.4): eight corners on a half-round end.
     */
    const ROUND_END = [
      { east: 0, north: 0 },
      { east: 8, north: 0 },
      { east: 10.12, north: 0.88 },
      { east: 11, north: 3 },
      { east: 10.12, north: 5.12 },
      { east: 8, north: 6 },
      { east: 0, north: 6 },
    ];
    const SLOPE = { degrees: 20, setBy: 'system' };
    const TRACED = {
      ...WITH_ROOF,
      roofs: [
        {
          id: randomUUID(),
          corners: ROUND_END,
          edges: ROUND_END.map(() => 'traced'),
          tracedOn: 'sky',
          height: null,
          shape: {
            is: 'any',
            setBy: 'person',
            faces: [
              {
                corners: [
                  { east: 0, north: 0 },
                  { east: 8, north: 0 },
                  { east: 10.12, north: 0.88 },
                  { east: 11, north: 3 },
                  { east: 0, north: 3 },
                ],
                slope: SLOPE,
                lowSide: 0,
              },
              {
                corners: [
                  { east: 0, north: 3 },
                  { east: 11, north: 3 },
                  { east: 10.12, north: 5.12 },
                  { east: 8, north: 6 },
                  { east: 0, north: 6 },
                ],
                slope: SLOPE,
                lowSide: 3,
              },
            ],
          },
          curves: [{ from: 1, sides: 4 }],
        },
      ],
    };

    it('a roof cut by traced lines, with a round side’s mark, saves, reads back whole and moves with a fixed pin', async () => {
      const made = await aDesign(owner(), await aLead(owner()));
      expect((await saveSite(owner(), made.design.id)).status).toBe(HttpStatus.OK);
      const saved = await owner().call('PUT', `/designs/${made.design.id}/document`, {
        baseVersion: 0,
        document: TRACED,
        opening: randomUUID(),
      });
      expect(saved.status).toBe(HttpStatus.OK);
      expect((await documentOf(owner(), made.design.id)).body.document).toEqual(TRACED);
      expect((await saveSite(owner(), made.design.id, aSite({ pin: fixedPin() }))).status).toBe(
        HttpStatus.OK,
      );
      const moved = (await documentOf(owner(), made.design.id)).body.document.roofs[0];
      const shift = FIX_M * PICTURE_SCALE;
      const sent = TRACED.roofs[0];
      expect(moved?.curves).toEqual(sent?.curves);
      expect(cornersOf(moved?.shape?.faces?.[1]?.corners)).toEqual(
        cornersOf(
          sent?.shape.faces[1]?.corners.map((c) => ({ east: c.east - shift, north: c.north })),
        ),
      );
    });

    it('a round side’s mark that no longer fits its corners is kept as sent, never refused', async () => {
      const made = await aDesign(owner(), await aLead(owner()));
      expect((await saveSite(owner(), made.design.id)).status).toBe(HttpStatus.OK);
      const stale = { ...TRACED, roofs: [{ ...TRACED.roofs[0], curves: [{ from: 5, sides: 6 }] }] };
      const saved = await owner().call('PUT', `/designs/${made.design.id}/document`, {
        baseVersion: 0,
        document: stale,
        opening: randomUUID(),
      });
      expect(saved.status).toBe(HttpStatus.OK);
      expect((await documentOf(owner(), made.design.id)).body.document).toEqual(stale);
    });

    it.each([
      ['a curve of three sides', { from: 1, sides: 3 }],
      ['a curve with a word it does not know', { from: 1, sides: 4, bend: 0.5 }],
    ])('%s is refused, and nothing is saved', async (_why, curve) => {
      const made = await aDesign(owner(), await aLead(owner()));
      expect((await saveSite(owner(), made.design.id)).status).toBe(HttpStatus.OK);
      const bad = { ...TRACED, roofs: [{ ...TRACED.roofs[0], curves: [curve] }] };
      const saved = await owner().call('PUT', `/designs/${made.design.id}/document`, {
        baseVersion: 0,
        document: bad,
        opening: randomUUID(),
      });
      expect(saved.status).toBe(HttpStatus.BAD_REQUEST);
      expect((await documentOf(owner(), made.design.id)).body.version).toBe(0);
    });
  },
);
