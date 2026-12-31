import type { BoxPlaceRead, InHand, WirePlace } from '@raylinea/domain';

/** What the bar of the Wiring step shows of a thing in hand. A length a cable has not told yet is `null`. */
export interface MoveView {
  readonly thing: InHand;
  /** What a board in hand is called by; `null` for another thing. */
  readonly board: string | null;
  readonly nth: number | null;
  readonly count: number;
  readonly on: WirePlace['on'] | null;
  readonly room: boolean;
  /** Where the hand holds it now, it cannot be. */
  readonly refused: BoxPlaceRead['refused'] | 'no_room';
  /** Where it stands already, something is in its place. */
  readonly blocked: BoxPlaceRead['refused'] | 'walkway';
  readonly warns: BoxPlaceRead['warns'];
  /** What to know of a place with nothing wrong. */
  readonly tip: BoxPlaceRead['tip'] | null;
  /** What a person needs free before it, in metres. */
  readonly walkM: number;
  /** Its wall or its roof is gone: a new place is shown in blue. */
  readonly gone: 'wall' | 'roof' | null;
  /** Made for inside, and it stands in the rain. */
  readonly rain: boolean;
  /** Hours of sun a day; `null` while they are worked out, and for what has none to say. */
  readonly hours: number | null;
  /** The sun is on it for most of the day. */
  readonly full: boolean;
  readonly metres: number | null;
  readonly lossPercent: number | null;
  /** More than a cable should lose: a thicker one is better. */
  readonly loses: boolean;
  /** And no cable is thicker: only a nearer place helps. */
  readonly thickest: boolean;
  /** Its wall or its roof is gone, and the studio's own place for it shows in blue. */
  readonly blue: boolean;
  /** It left the place where it was, or the studio would stand it elsewhere: *Put it back*. */
  readonly back: boolean;
  /** It has not moved since *Move* opened: the line says how. */
  readonly still: boolean;
  /** A cable that a person bent does not go by that bend any more: this move left it behind. */
  readonly unbent: boolean;
  /** The studio's guess of the meter, which nobody said is right. */
  readonly guess: boolean;
  /** Under the finger now, and not let go yet. */
  readonly dragged: boolean;
}
