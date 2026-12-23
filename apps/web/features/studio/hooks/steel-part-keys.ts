import type { SteelBarActs, SteelRowsMoves } from '@raylinea/data/react';

/**
 * The keys of a picked part that is no leg: the arrows move a purlin up or down its
 * panel and a join along the row, 5 cm (1 cm with Shift), and a beam one leg line along the row;
 * Delete takes it out where it may go.
 */

/** An arrow key, or an arrow of the part's pill, moves a purlin or a join this far; with Shift this little. */
const STEP_M = 0.05;
const FINE_M = 0.01;

/** Which way an arrow key moves a part: up and right on, down and left back; `0` for any other key. */
const wayOf = (key: string): -1 | 0 | 1 => {
  if (key === 'ArrowUp' || key === 'ArrowRight') return 1;
  return key === 'ArrowDown' || key === 'ArrowLeft' ? -1 : 0;
};

/** A part moved one step on (`1`) or back (`-1`): a purlin up its panel, a join or a beam along the row. */
export function partNudged(
  acts: SteelBarActs,
  moves: SteelRowsMoves,
  way: -1 | 1,
  fine = false,
): boolean {
  const by = way * (fine ? FINE_M : STEP_M);
  if (acts.kind === 'purlin') moves.purlinBy(by);
  else if (acts.kind === 'join') moves.joinBy(by);
  else if (acts.kind === 'beam') moves.beamBy(way);
  else return false;
  return true;
}

/** The part an arrow key moves; `false` for another key or a part no arrow moves. */
export function partArrowed(
  acts: SteelBarActs,
  moves: SteelRowsMoves,
  key: string,
  fine: boolean,
): boolean {
  const way = wayOf(key);
  return way !== 0 && partNudged(acts, moves, way, fine);
}

/** A part taken out by Delete, where it may go. */
export function partDropped(acts: SteelBarActs, moves: SteelRowsMoves): void {
  if (acts.kind === 'purlin' && acts.canDrop) moves.purlinDrop();
  if (acts.kind === 'brace') moves.braceDrop();
  if (acts.kind === 'join' && acts.drop !== null) moves.joinDrop();
  if (acts.kind === 'beam') moves.beamDrop();
}
