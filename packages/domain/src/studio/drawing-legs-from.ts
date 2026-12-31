import type { StudioDocument } from './document';
import type { PlanAsk } from './drawing-plan';
import type { GroundPoint } from './ground';
import { letterOf } from './letters-of';
import { rowSurfaceOf } from './panel-stand';
import type { P2 } from './steel-maker-input';

/** The corner of its roof that the places of a table are measured from, and the two ways of the tape. */
export interface TapeFrom {
  readonly letter: string;
  readonly at: GroundPoint;
  /** Along the wall or the edge that the table runs beside, and square to it, over the table. */
  readonly along: P2;
  readonly up: P2;
  /** Two walls meet there, a person chose the place, or the roof only ends there. */
  readonly of: 'walls' | 'person' | 'edge';
  /** A tape on a sloped side reads more than the plan shows: so many times as much, on each of its two ways. */
  readonly slope: { readonly along: number; readonly up: number };
}

/** How far a place is from a corner, as its tape reads. */
export const tapedTo = (
  { at, along, up, slope }: TapeFrom,
  { east, north }: GroundPoint,
): { readonly along: number; readonly up: number } => {
  const [e, n] = [east - at.east, north - at.north];
  return {
    along: (e * along[0] + n * along[1]) * slope.along,
    up: (e * up[0] + n * up[1]) * slope.up,
  };
};

/** The outline of what a row stands on: its side of the roof, or the whole roof. */
function standsWithin(
  { roofs }: StudioDocument,
  scene: PlanAsk['scene'],
  [roof, side]: readonly [number, number | null],
): readonly GroundPoint[] {
  const own = scene.faces.filter((face) => face.roof === roof);
  return (side === null ? undefined : own[side]?.corners) ?? roofs[roof]?.corners ?? [];
}

const RADIANS = Math.PI / 180;

/**
 * Where a tape starts for a table that no two walls stand near: the corner of its side of the roof that lies before
 * the table and at its left, the nearest one.
 */
export function edgeFrom(
  { document, scene }: Pick<PlanAsk, 'document' | 'scene'>,
  { row, roof }: PlanAsk['tables'][number],
  places: readonly GroundPoint[],
): Omit<TapeFrom, 'letter'> | null {
  const { side, ground } = rowSurfaceOf(scene, roof, row.at);
  const turn = row.turnDeg * RADIANS;
  // A row's turn is the way it looks: its low edge lies there, and a person before it has it from left to right.
  const along: P2 = [-Math.cos(turn), Math.sin(turn)];
  const up: P2 = [-Math.sin(turn), -Math.cos(turn)];
  // Each way of the tape climbs as much as it looks up the slope: one across it is measured on the level.
  const off = turn - ground.downDeg * RADIANS;
  const steep = Math.tan(ground.slopeDeg * RADIANS);
  const slope = {
    along: Math.hypot(1, steep * Math.sin(off)),
    up: Math.hypot(1, steep * Math.cos(off)),
  };
  const starts = standsWithin(document, scene, [roof, side]).map((at) => {
    const from = { at, along, up, of: 'edge' as const, slope };
    const taped = places.map((place) => tapedTo({ ...from, letter: '' }, place));
    const least = (way: 'along' | 'up') => Math.min(...taped.map((one) => one[way]));
    const [alongM, upM] = [least('along'), least('up')];
    // A corner that the table reaches past is no place to start: it costs more the farther that is.
    const past = Math.max(0, -alongM) + Math.max(0, -upM);
    return { from, cost: Math.abs(alongM) + Math.abs(upM) + past * PAST };
  });
  const [first] = starts.sort((a, b) => a.cost - b.cost);
  return first?.from ?? null;
}
const PAST = 100;

/** Each corner once by a letter of its own, after the letters that are taken. */
export function lettered(taken: number) {
  const letters = new Map<string, string>();
  return ({ east, north }: GroundPoint): string => {
    const key = `${east.toFixed(3)} ${north.toFixed(3)}`;
    const letter = letters.get(key) ?? letterOf(taken + letters.size);
    letters.set(key, letter);
    return letter;
  };
}
