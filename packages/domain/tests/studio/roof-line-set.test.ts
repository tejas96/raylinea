import { describe, expect, it } from 'vitest';
import { roofBuilt } from '../../src/studio/roof-built';
import { cornerDragged } from '../../src/studio/roof-edit';
import { handFacesDrawn } from '../../src/studio/roof-hand-faces';
import { lengthSet } from '../../src/studio/roof-length';
import { roofLineFinished } from '../../src/studio/roof-line-set';
import type { RoofLine } from '../../src/studio/roof-lines';
import { roofMoved, roofToCentimetre } from '../../src/studio/roof-move';
import { ROOF_HAND_FACES_MAX } from '../../src/studio/roof-parts';
import { roofNumberOf } from '../../src/studio/roof-values';
import { box, designOf, FACTS, p, roofOf } from './roof-meet-support';

/** A line finished, taken off, dragged; a face turned (the pencil plan's 4.1–4.3). */

import { finished, flat, LATITUDE, line } from './roof-line-support';

describe('a line finished on a roof', () => {
  it('a gable by one line: two faces, any shape, the roof built from them', () => {
    const { document, loose } = finished();
    const roof = document.roofs[0];
    expect(roof?.shape).toMatchObject({ is: 'any', setBy: 'person' });
    expect(roof === undefined ? 'none' : handFacesDrawn(roof)).toBe('whole');
    expect(loose).toEqual([]);
    const built = roof === undefined ? null : roofBuilt(roof, FACTS);
    expect(built?.built).toBe('any');
    expect(built?.faces).toHaveLength(2);
  });

  it('a line off the middle: each face’s row reads the slope it stands at to meet the other', () => {
    const { document } = finished(flat(), [line([0, 2], [10, 2])]);
    const rows = [0, 1].map(
      (face) => roofNumberOf(document, { roof: 0, key: 'slope', face }, FACTS)?.value ?? 0,
    );
    const built = roofBuilt(document.roofs[0] as never, FACTS).faces.map((each) => each.slopeDeg);
    expect(rows[0]).not.toBe(rows[1]);
    expect(rows.sort()).toEqual(built.map((each) => Math.round(each * 10) / 10).sort());
  });

  it('a line that meets nothing waits loose, and nothing is cut', () => {
    const done = roofLineFinished(flat(), 0, line([3, 3], [7, 3]), [], FACTS, LATITUDE);
    expect(done).toEqual({ kind: 'loose', loose: [line([3, 3], [7, 3])] });
  });

  it('a hip by five lines: the ridge waits loose until the corner lines meet it', () => {
    const ridge = line([3, 3], [7, 3]);
    const { document, loose } = finished(flat(), [
      ridge,
      line([0, 0], [3, 3]),
      line([0, 6], [3, 3]),
      line([10, 0], [7, 3]),
      line([10, 6], [7, 3]),
    ]);
    expect(loose).toEqual([]);
    expect(document.roofs[0]?.shape?.faces).toHaveLength(4);
  });

  it('a line the roof already holds changes nothing', () => {
    const { document } = finished();
    const again = roofLineFinished(document, 0, line([0, 3], [10, 3]), [], FACTS, LATITUDE);
    expect(again.kind).toBe('loose');
  });

  it('a roof on top of the cut roof is left as it is', () => {
    const top = { ...roofOf('stair', box(1, 1, 2, 2)), on: 'house' };
    const document = designOf(roofOf('house', box(0, 0, 10, 6)), top);
    expect(finished(document).document.roofs[1]).toBe(top);
  });

  it.each([
    [ROOF_HAND_FACES_MAX - 1, 'cut'],
    [ROOF_HAND_FACES_MAX, 'refused'],
  ])('%s lines across a long roof: %s', (count, kind) => {
    const long = designOf(roofOf('long', box(0, 0, 100, 6)));
    const lines = Array.from({ length: count }, (_, i) => line([(i + 1) * 3, 0], [(i + 1) * 3, 6]));
    const last = lines.at(-1) as RoofLine;
    const before = finished(long, lines.slice(0, -1)).document;
    expect(roofLineFinished(before, 0, last, [], FACTS, LATITUDE).kind).toBe(kind);
  });
});

describe('the outline moved under the lines', () => {
  it('a corner dragged: the lines on it and along its edges move with it, the faces stay whole', () => {
    const { document } = finished();
    const dragged = cornerDragged(document, 0, 2, p(12, 8), false);
    const roof = dragged.document.roofs[0];
    expect(roof === undefined ? 'none' : handFacesDrawn(roof)).toBe('whole');
    expect(roof?.shape?.faces?.flatMap((face) => face.corners)).toContainEqual(p(11, 4));
  });

  it.each([
    ['shorter', 8],
    ['longer', 12],
  ])(
    'a length typed %s: the lines follow the corner it moves, the faces stay whole',
    (_way, metres) => {
      const { document } = finished();
      // A second true length: the first sizes the picture, the next moves one corner.
      const first = lengthSet(document, 0, 1, 6, 'typed');
      const sized = first.kind === 'done' ? first.document : document;
      const set = lengthSet(sized, 0, 0, metres, 'typed');
      const roof = set.kind === 'done' ? set.document.roofs[0] : undefined;
      expect(roof === undefined ? 'none' : handFacesDrawn(roof)).toBe('whole');
    },
  );

  it('a roof with lines moved and kept to the centimetre: the faces go with it', () => {
    const { document } = finished();
    const moved = roofMoved(document, 0, { east: 3.333, north: 1 }, null);
    const roof = roofToCentimetre(moved.document.roofs[0] as never);
    expect(handFacesDrawn(roof)).toBe('whole');
  });
});

describe('a design saved before lines', () => {
  it('its faces drawn by hand still build, and a line on it cuts round them', () => {
    const drawn = roofOf('drawn', box(0, 0, 8, 4), {
      shape: {
        is: 'any',
        setBy: 'person',
        faces: [
          { corners: box(0, 0, 4, 4), slope: { degrees: 20, setBy: 'person' }, lowSide: 0 },
          { corners: box(4, 0, 4, 4), slope: { degrees: 20, setBy: 'person' }, lowSide: 0 },
        ],
      },
    });
    expect(roofBuilt(drawn, FACTS).faces).toHaveLength(2);
    const done = roofLineFinished(designOf(drawn), 0, line([0, 2], [8, 2]), [], FACTS, LATITUDE);
    expect(done.kind === 'cut' ? done.document.roofs[0]?.shape?.faces : []).toHaveLength(4);
  });
});
