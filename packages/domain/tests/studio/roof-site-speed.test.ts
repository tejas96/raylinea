import { describe, expect, it } from 'vitest';
import { cornerDragged } from '../../src/studio/roof-edit';
import { roofAreaM2, roofsAreaM2 } from '../../src/studio/roof-free-ground';
import { roofFloorM } from '../../src/studio/roof-levels';
import { meetingOf } from '../../src/studio/roof-meet';
import { roofMoved } from '../../src/studio/roof-move';
import { edgesOf } from '../../src/studio/roof-open-edges';
import { setbackLines } from '../../src/studio/roof-setback';
import { SNAP_REACH_MAX_M, snapTargetsOf } from '../../src/studio/roof-snap';
import { draftSpot } from '../../src/studio/roof-snap-spot';
import { box, designOf, FACTS, roofOf, stairOn } from './roof-meet-support';

/**
 * The whole site worked out together at the roof cap: 100 houses, each with
 * a stair room — every roof's parapets, setback line and area, and the site's area. A phone four
 * times slower than this machine must stay smooth while a corner is dragged, so the whole site is
 * held to a quarter of the time a person feels as a wait, and one roof's share of it to a frame.
 */
const HOUSES = 100;
const ACROSS = 10;
const PITCH = 14;
/** A person feels a wait past this many milliseconds; a phone four times slower gets a quarter. */
const FELT_MS = 400;
const SLOWER = 4;
const FRAME_MS = 16;

/** How many times each batch is timed: the fastest counts. */
const ROUNDS = 3;

interface Spot {
  readonly east: number;
  readonly north: number;
}

/**
 * The yardstick: a fixed piece of work of the roof maths' kind — rings of corners, each one's box,
 * which spots lie inside it and its sides in order — that imports nothing, so no change to the
 * product moves it. Its time tells how fast this run is, whatever slows it.
 */
function yardstick(): number {
  let sum = 0;
  const lengths = new Map<number, number>();
  for (let turn = 0; turn < 300; turn++) {
    const ring: Spot[] = Array.from({ length: 12 }, (_, corner) => {
      const at = (corner / 12) * 2 * Math.PI + turn * 0.01;
      return { east: 5 * Math.cos(at), north: 5 * Math.sin(at) };
    });
    const shortest = Math.round(shortestSideM(ring) * 100);
    lengths.set(shortest, (lengths.get(shortest) ?? 0) + 1);
    sum += spotsWithin(ring) + lengths.size;
  }
  return sum;
}

/** How many of 16 spots spread over the ring's box lie inside the ring. */
function spotsWithin(ring: readonly Spot[]): number {
  let west = Number.POSITIVE_INFINITY;
  let south = Number.POSITIVE_INFINITY;
  for (const spot of ring) {
    if (spot.east < west) west = spot.east;
    if (spot.north < south) south = spot.north;
  }
  let inside = 0;
  for (let k = 0; k < 16; k++) {
    if (within(ring, { east: west + (10 * k) / 16, north: south + (10 * ((k * 7) % 16)) / 16 })) {
      inside += 1;
    }
  }
  return inside;
}

/** The ring's shortest side, in metres, found by putting its sides in order. */
function shortestSideM(ring: readonly Spot[]): number {
  const sides = ring
    .map((from, i) => {
      const to = ring[(i + 1) % ring.length] ?? from;
      return { from, length: Math.hypot(to.east - from.east, to.north - from.north) };
    })
    .sort((a, b) => a.length - b.length || a.from.east - b.from.east);
  return sides[0]?.length ?? 0;
}

/** The spot lies inside the ring: the sides a line east of it crosses are odd in number. */
function within(ring: readonly Spot[], at: Spot): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i] ?? at;
    const b = ring[j] ?? at;
    const crosses =
      a.north > at.north !== b.north > at.north &&
      at.east < ((b.east - a.east) * (at.north - a.north)) / (b.north - a.north) + a.east;
    if (crosses) inside = !inside;
  }
  return inside;
}

/**
 * The yardstick's time on the desktop the budgets below are written for, in milliseconds. It is
 * what "this machine" means in this file, so it stays when the machines change.
 */
const YARDSTICK_DESKTOP_MS = 0.65;
const YARDSTICK_RUNS = 5;

/** The fine clock every runtime has; none of the libs this package compiles with names it. */
declare const performance: { now(): number };

/** The mean time of one run, in milliseconds, over `runs` runs timed together. */
function meanMs(run: () => unknown, runs: number): number {
  const started = performance.now();
  for (let i = 0; i < runs; i++) run();
  return (performance.now() - started) / runs;
}

/**
 * A run's time as that desktop would take it, in milliseconds. A shared CI machine and the coverage
 * counters make a run read several times its own time, so a batch times the yardstick, the runs and
 * the yardstick again, and the runs are scaled by how much slower than that desktop the faster
 * yardstick was. The fastest of three batches counts, after one run to warm up: another job on the
 * machine only ever slows a batch.
 */
function desktopMs(run: () => unknown, runs: number): number {
  run();
  meanMs(yardstick, YARDSTICK_RUNS);
  let fastest = Number.POSITIVE_INFINITY;
  for (let round = 0; round < ROUNDS; round++) {
    const before = meanMs(yardstick, YARDSTICK_RUNS);
    const taken = meanMs(run, runs);
    const after = meanMs(yardstick, YARDSTICK_RUNS);
    const slower = Math.min(before, after) / YARDSTICK_DESKTOP_MS;
    fastest = Math.min(fastest, taken / slower);
  }
  return fastest;
}

const SITE = designOf(
  ...Array.from({ length: HOUSES }, (_, i) => {
    const west = (i % ACROSS) * PITCH;
    const south = Math.floor(i / ACROSS) * PITCH;
    return [
      roofOf(`house-${i}`, box(west, south, 10, 8)),
      stairOn(box(west, south, 3, 3), `house-${i}`),
    ];
  }).flat(),
);

/** The site as a drag leaves it: a new list of roofs, so nothing worked out for the last one is reused. */
function wholeSite(): number {
  const site = { ...SITE, roofs: [...SITE.roofs] };
  let sum = roofsAreaM2(site);
  site.roofs.forEach((_, index) => {
    sum += roofAreaM2(site, index) + roofFloorM(site, index, FACTS);
    sum += edgesOf(site, index, FACTS).length + setbackLines(site, index, FACTS).length;
  });
  return sum;
}

describe('200 roofs worked out together', () => {
  it('the site holds 200 roofs', () => {
    expect(SITE.roofs).toHaveLength(2 * HOUSES);
  });

  it('every roof’s parapets, setback and area, and the site’s area, within a quarter of a felt wait', () => {
    expect(desktopMs(wholeSite, 3)).toBeLessThan(FELT_MS / SLOWER);
  });

  it('one roof’s share — what a dragged corner works out again — within a frame on that phone', () => {
    const one = () => {
      const site = { ...SITE, roofs: [...SITE.roofs] };
      return (
        edgesOf(site, 0, FACTS).length + setbackLines(site, 0, FACTS).length + roofAreaM2(site, 0)
      );
    };
    expect(desktopMs(one, 50)).toBeLessThan(FRAME_MS / SLOWER);
  });

  it('a new roof placed among 200 is met within a frame on that phone', () => {
    const place = () => meetingOf(SITE, box(4, 3, 2, 2), FACTS).kind;
    expect(place()).toBe('stair_room');
    expect(desktopMs(place, 20)).toBeLessThan(FRAME_MS / SLOWER);
  });

  // A pointer move while drawing asks the magnet once, for the spot; the draft's view and the bar
  // check the spot where it stands. A drag step asks once for the corner or the roof in hand.
  const PER_MOVE = 1;
  /** 200 roofs of ten corners, each turned a little more than the last: no two walls share a line. */
  const TURNED = designOf(
    ...Array.from({ length: 2 * HOUSES }, (_, i) => {
      const turn = (i * 0.7 * Math.PI) / 180;
      const corners = Array.from({ length: 10 }, (_, k) => {
        const at = (k / 10) * 2 * Math.PI + turn;
        return {
          east: (i % 20) * PITCH + 5 * Math.cos(at),
          north: Math.floor(i / 20) * PITCH + 5 * Math.sin(at),
        };
      });
      return roofOf(`turned-${i}`, corners);
    }),
  );

  it('the magnet over 200 roofs: a pointer move while drawing within a frame on that phone', () => {
    const targets = snapTargetsOf(TURNED.roofs);
    const drawn = [
      { east: -20, north: -20 },
      { east: -10, north: -20 },
    ];
    const ms = desktopMs(
      () => draftSpot(drawn, { east: 10.2, north: 0.3 }, targets, true, SNAP_REACH_MAX_M),
      20,
    );
    expect(ms * PER_MOVE).toBeLessThan(FRAME_MS / SLOWER);
  });

  it('the magnet over 200 roofs: a corner dragged and a roof moved, each within a frame on that phone', () => {
    const corner = desktopMs(
      () => cornerDragged(TURNED, 0, 1, { east: 5.2, north: 0.3 }, true),
      20,
    );
    const moved = desktopMs(() => roofMoved(TURNED, 0, { east: 0.3, north: 0.3 }, []), 20);
    expect(corner).toBeLessThan(FRAME_MS / SLOWER);
    expect(moved).toBeLessThan(FRAME_MS / SLOWER);
  });
});
