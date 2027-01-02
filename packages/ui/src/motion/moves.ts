type Moves = typeof import('./late-moves');

/** The code that moves things, once it is there. */
export const moves: { now: Moves | null } = { now: null };

export async function bringMoves(): Promise<Moves> {
  moves.now ??= await import('./late-moves');
  return moves.now;
}
