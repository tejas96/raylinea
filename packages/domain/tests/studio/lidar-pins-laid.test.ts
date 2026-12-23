import { describe, expect, it } from 'vitest';
import { lidarPinsLaidOf, PIN_LIFT_PX, type PinAsk } from '../../src/studio/lidar-pins-laid';

/**
 * Where LiDAR's pins stand (the LiDAR board, frames 5–7; L6): a dot on its roof and a
 * short number over it; none for a roof off the frame or under a control; near an edge the number
 * moves in and the dot stays; close ones join into one mark.
 */

const ROOM = { width: 400, height: 300, tagHeight: 20, joinedWidth: 40, keepOff: [] };
const pin = (roof: number, x: number | null, y = 150, width = 40): PinAsk => ({
  roof,
  dot: x === null ? null : { x, y },
  width,
});
const laid = (asks: readonly PinAsk[], room = {}) =>
  lidarPinsLaidOf(asks, { ...ROOM, ...room }).map((p) => ({
    roofs: p.roofs.join(','),
    x: p.at.x,
    y: p.at.y,
  }));

describe('one pin', () => {
  it.each([
    [
      'in the open: its number just over its dot',
      [pin(0, 200)],
      [{ roofs: '0', x: 200, y: 150 - PIN_LIFT_PX - 10 }],
    ],
    ['behind the camera: none', [pin(0, null)], []],
    ['its roof off the frame on the left: none', [pin(0, 7)], []],
    [
      'just inside the frame: the number moves in, the dot stays',
      [pin(0, 9)],
      [{ roofs: '0', x: 28, y: 131 }],
    ],
    ['near the right edge: the number moves in', [pin(0, 390)], [{ roofs: '0', x: 372, y: 131 }]],
    ['its roof off the frame below: none', [pin(0, 200, 295)], []],
    ['its number would leave the top: none', [pin(0, 200, 30)], []],
    ['its number just fits at the top', [pin(0, 200, 37)], [{ roofs: '0', x: 200, y: 18 }]],
  ] as const)('%s', (_, asks, out) => {
    expect(laid(asks)).toEqual(out);
  });
});

describe('a pin never stands on a control', () => {
  it.each([
    ['its number under the switch: none', { at: { x: 200, y: 120 }, width: 100, height: 30 }, []],
    [
      'the control clear of it by 5 px: it stands',
      { at: { x: 200, y: 101 }, width: 100, height: 30 },
      ['0'],
    ],
    [
      'the control 3 px off: too near, none',
      { at: { x: 200, y: 103 }, width: 100, height: 30 },
      [],
    ],
  ] as const)('%s', (_, keepOff, out) => {
    expect(laid([pin(0, 200)], { keepOff: [keepOff] }).map((p) => p.roofs)).toEqual(out);
  });
});

describe('close ones join into one mark', () => {
  it.each([
    ['apart: two pins', [pin(0, 100), pin(1, 160)], ['0', '1']],
    ['their numbers 5 px apart: two pins', [pin(0, 100), pin(1, 145)], ['0', '1']],
    ['their numbers 3 px apart: one mark', [pin(0, 100), pin(1, 143)], ['0,1']],
    ['one on another: one mark', [pin(0, 100), pin(1, 102, 155)], ['0,1']],
    ['three in a row join one by one', [pin(2, 100), pin(0, 125), pin(1, 150)], ['0,1,2']],
    ['a far one stays apart', [pin(0, 100), pin(1, 120), pin(2, 300)], ['0,1', '2']],
  ] as const)('%s', (_, asks, out) => {
    expect(laid(asks).map((p) => p.roofs)).toEqual(out);
  });

  it('the mark stands over the middle of its dots, at the higher number, and keeps every dot', () => {
    const [mark] = lidarPinsLaidOf([pin(0, 100, 150), pin(1, 120, 140)], ROOM);
    expect(mark?.at).toEqual({ x: 110, y: 140 - PIN_LIFT_PX - 10 });
    expect(mark?.dots).toEqual([
      { x: 100, y: 150 },
      { x: 120, y: 140 },
    ]);
  });

  it('a joined mark is laid at its own tag’s width: near an edge it moves in by it', () => {
    const [mark] = lidarPinsLaidOf([pin(0, 370), pin(1, 385)], { ...ROOM, joinedWidth: 90 });
    expect(mark?.at.x).toBe(400 - 8 - 45);
  });

  it('a mark that lands on a control is not drawn', () => {
    // Clear of each pin's own number, but where the joined mark would stand.
    const keepOff = [{ at: { x: 100, y: 112 }, width: 4, height: 4 }];
    expect(laid([pin(0, 100), pin(1, 136, 140)], { keepOff })).toEqual([]);
    expect(laid([pin(0, 100)], { keepOff })).toHaveLength(1);
  });
});
