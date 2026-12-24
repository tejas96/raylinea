import { MM_PER_M } from '../format/measurement';
import type { CableStretch, CableWay } from './cables';
import type { ModelPoint } from './roof-scene';
import type { StringId } from './wiring-ids';

/**
 * Where the cables of strings lie together once they left the frames, which is where a pipe or a tray holds
 * them. Strings that go one way read their ways off one search, so they share its points: a stretch between
 * two of those is one place, however many cables lie there.
 */

/** A string's ways off the frames: one for each of its cables that goes there. */
export interface OffFrames {
  readonly string: StringId;
  readonly ways: readonly CableWay[];
}

/** Shorter than this it is no stretch: a turn at one point. */
const NONE_M = 0.001;

const nameOf = ({ east, north, up }: ModelPoint): string =>
  [east, north, up].map((each) => Math.round(each * MM_PER_M)).join(' ');

/** A straight piece of a way that has a length, named the same from both of its ends. */
function* stretchesAlong({ from, pieces }: CableWay): Generator<readonly [string, number]> {
  let at = from;
  for (const { to } of pieces) {
    const metres = Math.hypot(to.east - at.east, to.north - at.north, to.up - at.up);
    const [a, b] = [nameOf(at), nameOf(to)];
    at = to;
    if (metres >= NONE_M) yield [a < b ? `${a}|${b}` : `${b}|${a}`, metres];
  }
}

/** Every stretch by who lies there: the metres of all the places the same cables share. */
export function stretchesOf(all: readonly OffFrames[]): readonly CableStretch[] {
  const places = new Map<string, { readonly metres: number; readonly cables: StringId[] }>();
  for (const { string, ways } of all) {
    for (const [name, metres] of ways.flatMap((way) => [...stretchesAlong(way)])) {
      const place = places.get(name);
      if (place === undefined) places.set(name, { metres, cables: [string] });
      else place.cables.push(string);
    }
  }
  const out = new Map<string, { metres: number; readonly cables: readonly StringId[] }>();
  for (const { metres, cables } of places.values()) {
    const key = cables.join();
    const had = out.get(key);
    if (had === undefined) out.set(key, { metres, cables });
    else had.metres += metres;
  }
  return [...out.values()];
}
