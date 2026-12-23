import { describe, expect, it } from 'vitest';
import { roofStepAfter } from '../../src/studio/roof-step';
import { box, designOf, SHED, TERRACE } from './roof-meet-support';
import { draw, KERNEL, run, saidOf } from './roof-step-support';

const HOUSE = designOf(TERRACE, SHED);

/** A new roof's kind question: its ticked answer, tapped, ends it. */
describe('the kind question', () => {
  it('“Building?” with Building ticked: a tap on it ends the question, and changes nothing (L7)', () => {
    const closed = run(draw(box(20, 0, 4, 4), HOUSE), HOUSE);
    expect(saidOf(closed.state)).toMatchObject({ kind: 'closed' });
    const tapped = roofStepAfter(
      closed.state,
      { kind: 'make', roof: 2, into: 'building', ...KERNEL },
      closed.document,
    );
    expect(tapped.commit).toBeNull();
    expect(saidOf(tapped.state)).toBeNull();
  });
});
