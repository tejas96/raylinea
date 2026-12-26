import { STEEL_SPAN_M } from '../format/steel-ranges';

/**
 * Where a frame's legs stand up the tilt of a table: the front and the back line, and how many middle
 * lines stand between them. The maker places its legs by it, and the step's dot counts them by it with
 * no maker asked, so the two never differ.
 */

/** A leg stands this far inside the first and the last purlin. */
const LEG_IN_M = 0.06;
/**
 * A sideways row's short rails run from this share of a panel in from its low edge to as far in from
 * its high edge; its legs, and the long bars that lie on them, stand 0.1 m further in.
 */
export const SIDEWAYS_IN_SHARE = 0.1;
const SIDEWAYS_LEG_IN_M = 0.1;

/** A stretch of a table as its legs read it, metres up from its low edge. */
export interface LegsUnder {
  /** Its purlins' places, lowest first. */
  readonly purlins: readonly number[];
  /** Its front row's depth, and one panel's. */
  readonly deepM: number;
  readonly upM: number;
  /** One row alone whose panels lie sideways. */
  readonly sideways: boolean;
  /** Where a tent's two sides meet, on their one line of top legs; `null` for a row. */
  readonly ridgeM: number | null;
}

/** The front and the back line of legs, metres up the table. */
export function legEndsUp({ purlins, deepM, upM, sideways, ridgeM }: LegsUnder) {
  const inM = upM * SIDEWAYS_IN_SHARE + SIDEWAYS_LEG_IN_M;
  const front = sideways ? inM : (purlins[0] ?? 0) + LEG_IN_M;
  const back = sideways ? deepM - inM : (purlins.at(-1) ?? deepM) - LEG_IN_M;
  return { front, back: ridgeM ?? back };
}

/** The fewest middle lines of legs that keep each span of a rafter within `mostM`. */
export const legMiddlesOf = (front: number, back: number, mostM: number): number =>
  Math.max(0, Math.ceil((back - front) / Math.max(mostM, STEEL_SPAN_M.min) - 1e-9) - 1);
