import { describe, expect, it } from 'vitest';
import type { GroundPoint } from '../../src/studio/ground';
import { roofBuilt } from '../../src/studio/roof-built';
import { roofShapePicked } from '../../src/studio/roof-choices';
import { handFacesKept } from '../../src/studio/roof-hand-faces';
import { handFaceTurned, roofLineEndMoved, roofLineRemoved } from '../../src/studio/roof-line-set';
import { roofLinesOf } from '../../src/studio/roof-lines';
import { sideBearing } from '../../src/studio/roof-slope-way';
import { FACTS, p } from './roof-meet-support';

/** A line taken off or dragged, a face turned (the pencil plan's 4.3). */

import { finished, flat, LATITUDE, line } from './roof-line-support';

describe('a line changed later', () => {
  it('× takes it off: the two faces become one', () => {
    const { document } = finished();
    const after = roofLineRemoved(document, 0, 0, FACTS, LATITUDE);
    expect(after.roofs[0]?.shape?.faces).toHaveLength(1);
    expect(roofLinesOf(after.roofs[0] as never)).toEqual([]);
  });

  it('a face a person set keeps its slope when a line elsewhere goes', () => {
    const { document } = finished(flat(), [line([0, 3], [10, 3]), line([5, 3], [5, 6])]);
    const faces = document.roofs[0]?.shape?.faces ?? [];
    const south = faces.findIndex((face) => face.corners.every((corner) => corner.north <= 3));
    const set = {
      ...document,
      roofs: document.roofs.map((roof) => ({
        ...roof,
        shape: {
          ...roof.shape,
          is: 'any' as const,
          setBy: 'person' as const,
          faces: faces.map((face, i) =>
            i === south ? { ...face, slope: { degrees: 35, setBy: 'person' as const } } : face,
          ),
        },
      })),
    };
    const upright = roofLinesOf(set.roofs[0] as never).findIndex(
      (each) => each[0]?.east === each[1]?.east,
    );
    const after = roofLineRemoved(set, 0, upright, FACTS, LATITUDE);
    expect(after.roofs[0]?.shape?.faces?.map((face) => face.slope.setBy).sort()).toEqual([
      'person',
      'system',
    ]);
  });

  it('a line’s end drags along the edge it sits on', () => {
    const { document } = finished();
    const ridge = roofLinesOf(document.roofs[0] as never)[0];
    const end = ridge?.[0]?.east === 10 ? 0 : 1;
    const moved = roofLineEndMoved(document, 0, 0, end, p(11, 4), FACTS, LATITUDE);
    const lines = moved === null ? [] : roofLinesOf(moved.roofs[0] as never);
    expect(lines.flat()).toContainEqual(p(10, 4));
  });

  it('a line’s end dragged: the faces either side keep the slope a person set and the way they were turned', () => {
    const { document } = finished();
    const faces = document.roofs[0]?.shape?.faces ?? [];
    const set = {
      ...document,
      roofs: document.roofs.map((roof) => ({
        ...roof,
        shape: {
          ...roof.shape,
          is: 'any' as const,
          setBy: 'person' as const,
          faces: faces.map((face) => ({
            ...face,
            slope: { degrees: 33, setBy: 'person' as const },
          })),
        },
      })),
    };
    const turned = handFaceTurned(handFaceTurned(set, 0, 0), 0, 0);
    const lowBefore = handFacesKept(turned.roofs[0] as never)[0];
    const ridge = roofLinesOf(turned.roofs[0] as never)[0];
    const end = ridge?.[0]?.east === 10 ? 0 : 1;
    const moved = roofLineEndMoved(turned, 0, 0, end, p(10, 4), FACTS, LATITUDE);
    const after = handFacesKept(moved?.roofs[0] as never);
    expect(after.map((face) => face.slope)).toEqual([
      { degrees: 33, setBy: 'person' },
      { degrees: 33, setBy: 'person' },
    ]);
    const way = (face: (typeof after)[number] | undefined) =>
      face === undefined ? null : Math.round(sideBearing(face.corners, face.lowSide) / 10);
    expect(after.map(way)).toContain(way(lowBefore));
  });

  it('a long drag of a line’s end: each face keeps its own slope, none takes its neighbour’s', () => {
    const { document } = finished(flat(), [line([0, 2], [10, 2])]);
    const faces = document.roofs[0]?.shape?.faces ?? [];
    const slopeOf = (face: (typeof faces)[number]) =>
      face.corners.every((corner) => corner.north <= 2) ? 40 : 33;
    const set = {
      ...document,
      roofs: document.roofs.map((roof) => ({
        ...roof,
        shape: {
          ...roof.shape,
          is: 'any' as const,
          setBy: 'person' as const,
          faces: faces.map((face) => ({
            ...face,
            slope: { degrees: slopeOf(face), setBy: 'person' as const },
          })),
        },
      })),
    };
    const ridge = roofLinesOf(set.roofs[0] as never)[0];
    const end = ridge?.[0]?.east === 0 ? 0 : 1;
    const moved = roofLineEndMoved(set, 0, 0, end, p(0, 5.5), FACTS, LATITUDE);
    expect(
      handFacesKept(moved?.roofs[0] as never)
        .map((face) => face.slope.degrees)
        .sort(),
    ).toEqual([33, 40]);
  });

  it('a drag of a line’s end past a face’s middle: each face still keeps its own slope', () => {
    const { document } = finished(flat(), [line([10, 3.94], [0, 3.59])]);
    const faces = document.roofs[0]?.shape?.faces ?? [];
    const set = {
      ...document,
      roofs: document.roofs.map((roof) => ({
        ...roof,
        shape: {
          ...roof.shape,
          is: 'any' as const,
          setBy: 'person' as const,
          faces: faces.map((face, i) => ({
            ...face,
            slope: { degrees: 30 + i, setBy: 'person' as const },
          })),
        },
      })),
    };
    // The east end dragged down its side, past the south face's middle.
    const ridge = roofLinesOf(set.roofs[0] as never)[0];
    const end = ridge?.[0]?.east === 10 ? 0 : 1;
    const moved = roofLineEndMoved(set, 0, 0, end, p(10, 0.22), FACTS, LATITUDE);
    const after = handFacesKept(moved?.roofs[0] as never).map((face) => face.slope);
    expect(after.every((slope) => slope.setBy === 'person')).toBe(true);
    expect(after.map((slope) => slope.degrees).sort()).toEqual([30, 31]);
  });

  it('a drag that would leave the line meeting nothing is not taken', () => {
    const { document } = finished(flat(), [line([0, 3], [10, 3]), line([5, 3], [5, 6])]);
    const upright = roofLinesOf(document.roofs[0] as never).findIndex(
      (each) => each[0]?.east === each[1]?.east,
    );
    const end = roofLinesOf(document.roofs[0] as never)[upright]?.[0]?.north === 3 ? 0 : 1;
    // Its end on the ridge slides along the ridge, and stays on it.
    const moved = roofLineEndMoved(document, 0, upright, end, p(7, 2), FACTS, LATITUDE);
    expect(moved?.roofs[0]?.shape?.faces).toHaveLength(3);
  });

  it('a tap on a face’s arrow turns it to its next side: a butterfly from a gable', () => {
    const { document } = finished();
    const faces = document.roofs[0]?.shape?.faces ?? [];
    const turned = faces.reduce((now, _face, i) => {
      // Turn each face until it goes down to the ridge.
      let next = now;
      for (let k = 0; k < 4; k++) {
        const held = handFacesKept(next.roofs[0] as never)[i];
        const from = held?.corners[held.lowSide] as GroundPoint;
        const to = held?.corners[(held.lowSide + 1) % held.corners.length] as GroundPoint;
        if (from.north === 3 && to.north === 3) break;
        next = handFaceTurned(next, 0, i);
      }
      return next;
    }, document);
    expect(turned).not.toBe(document);
    const built = roofBuilt(turned.roofs[0] as never, FACTS);
    const ridge = built.faces.flatMap((face) => face.corners).filter((c) => c.north === 3);
    expect(ridge.every((corner) => Math.abs(corner.up) < 1e-9)).toBe(true);
  });

  it('a shape tile picked after lines: the tile wins and the lines go', () => {
    const { document } = finished();
    const hip = roofShapePicked(document, 0, 'hip', FACTS);
    expect(hip.roofs[0]?.shape).toEqual({ is: 'hip', setBy: 'person' });
  });
});
