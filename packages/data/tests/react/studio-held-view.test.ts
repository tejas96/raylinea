import {
  EMPTY_STUDIO_DOCUMENT,
  type GroundBox,
  ROOF_STEP_START,
  type RoofStepEvent,
  type RoofStepState,
  type RoofsPanel,
  roofStepAfter,
} from '@raylinea/domain';
import { describe, expect, it } from 'vitest';
import { heldViewOf } from '../../src/react/studio-held-view';

/**
 * The view held still while the bars change: a corner tapped stays under the finger,
 * so the map never moves between two taps unless a bar would cover what is drawn.
 */

const ROOF: GroundBox = { west: 0, east: 10, south: 0, north: 8 };
const SHUT: RoofsPanel = { open: 'none' };
const ROOFS: RoofsPanel = { open: 'roofs', lit: null };
const DRAW: RoofStepEvent = { kind: 'draw', magnet: false };
const tapAt = (east: number, north: number): RoofStepEvent => ({
  kind: 'tap',
  at: { east, north },
  system: 'metric',
});

function stepAfter(events: readonly RoofStepEvent[]): RoofStepState {
  let state: RoofStepState = ROOF_STEP_START;
  for (const event of events) state = roofStepAfter(state, event, EMPTY_STUDIO_DOCUMENT).state;
  return state;
}

describe('heldViewOf', () => {
  it.each([
    ['drawing, no roof, no corner yet', null, [DRAW], SHUT, { clear: null }],
    // While drawing the map never moves, even with a corner off a zoomed-in screen: a corner
    // tapped next must land under the finger.
    ['drawing, one corner on open ground', null, [DRAW, tapAt(20, -4)], SHUT, { clear: null }],
    [
      'drawing beside a roof, a corner off the screen: still held',
      ROOF,
      [DRAW, tapAt(20, -4), tapAt(900, -4)],
      SHUT,
      { clear: null },
    ],
    ['drawing beside a roof, no corner yet', ROOF, [DRAW], SHUT, { clear: null }],
    ['Roofs or the picker open', ROOF, [], ROOFS, { clear: ROOF }],
    ['looking, nothing open', ROOF, [], SHUT, null],
    ['looking, no roof', null, [], SHUT, null],
  ] as const)('%s', (_, fit, events, panel, held) => {
    expect(heldViewOf(fit, stepAfter(events), panel, false)).toEqual(held);
  });

  // A roof's sheet never moves the view (A6, N3): its roof is kept out from under it by the
  // camera's smallest move, never by the view's middle gliding to the room the sheet leaves.
  it.each([
    ['a roof’s sheet open, looking', ROOF, [], SHUT, { clear: null }],
    ['a roof’s sheet open over Roofs', ROOF, [], ROOFS, { clear: null }],
    ['a roof’s sheet open, drawing', ROOF, [DRAW], SHUT, { clear: null }],
  ] as const)('%s', (_, fit, events, panel, held) => {
    expect(heldViewOf(fit, stepAfter(events), panel, true)).toEqual(held);
  });
});
