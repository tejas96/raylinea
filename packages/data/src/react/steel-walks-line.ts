import {
  type GroundBox,
  ringBox,
  type SteelWalk,
  type WalkFault,
  type WalkId,
  type WalkSide,
} from '@raylinea/domain';

/**
 * The walkways' one line while the step rests: every rail the market's rule
 * asks that is not there, said once for all the walkways that lack one, with the place the camera shows;
 * then a market with no rule, the same way; then the legs that carry a raised walkway.
 */

/** Where the walkways a line names lie: their box, and the roof of the first, for its height. */
export interface WalksSeen {
  readonly box: GroundBox;
  readonly on: string;
}

/** The one line at the top while the walkways rest. */
export type WalksLine =
  | {
      readonly kind: 'no_rail';
      /** Each side of a walkway the rule asks a rail on that has none: *Add a rail* rails them all. */
      readonly sides: readonly { readonly walk: WalkId; readonly side: WalkSide }[];
      /** The highest fall among them, and whether it is to the ground. */
      readonly fallM: number;
      readonly toGround: boolean;
      readonly fromM: number | null;
      /** The rule's own clause, short: `IS 4912 cl. 5.2`. */
      readonly clause: string;
      readonly seen: WalksSeen;
    }
  | {
      readonly kind: 'no_rule';
      readonly walks: readonly WalkId[];
      /** The highest fall among them. */
      readonly fallM: number;
      readonly seen: WalksSeen;
    }
  /** A raised walkway on brackets: its legs' size is not from the code, which carries no people. */
  | { readonly kind: 'legs'; readonly code: string | null };

type NoRail = Extract<WalkFault, { kind: 'no_rail' }>;
type NoRule = Extract<WalkFault, { kind: 'no_rule' }>;

/** How many walkways a line of missing rails names: each once, however many of its sides lack one. */
export const railWalksOf = (line: Extract<WalksLine, { kind: 'no_rail' }>): number =>
  new Set(line.sides.map(({ walk }) => walk)).size;

/** The key × keeps a side's line put away by, for the rest of the visit. */
export const railKey = (walk: WalkId, side: WalkSide): string => `${walk}:${side}`;
export const ruleKey = (walk: WalkId): string => `${walk}:rule`;

/** Every key a line puts away with its ×: a walkway that comes to lack a rail later still shows. */
export function lineKeys(line: WalksLine): readonly string[] {
  if (line.kind === 'no_rail') return line.sides.map(({ walk, side }) => railKey(walk, side));
  if (line.kind === 'no_rule') return line.walks.map(ruleKey);
  return [];
}

/** The rule's own clause, short: its first part (`IS 4912 cl. 5.2`). */
const clauseOf = (source: string): string => source.split(/[,;]/)[0]?.trim() ?? source;

const highest = <Fault extends { readonly fallM: number }>(faults: readonly Fault[]): Fault =>
  faults.reduce((most, one) => (one.fallM > most.fallM ? one : most));

/** The ground the camera keeps round the walkways a line names: their edges and the fall beside them. */
const SEEN_ROOM_M = 3;

function seenOf(walks: readonly SteelWalk[], ids: ReadonlySet<WalkId>): WalksSeen {
  const named = walks.filter((walk) => ids.has(walk.id));
  return {
    box: ringBox(
      named.flatMap((walk) => walk.line),
      SEEN_ROOM_M,
    ),
    on: named[0]?.on ?? '',
  };
}

/**
 * The line at the top while the walkways rest: a rail the rule asks that is not there first, then a
 * market with no rule, then the legs that carry a raised walkway.
 */
export function walksLineOf(
  walks: readonly SteelWalk[],
  faults: readonly WalkFault[],
  code: string | null,
  hidden: ReadonlySet<string>,
): WalksLine | null {
  const rails = faults.filter(
    (fault): fault is NoRail =>
      fault.kind === 'no_rail' && !hidden.has(railKey(fault.walk, fault.side)),
  );
  if (rails.length > 0) {
    const worst = highest(rails);
    const ids = new Set(rails.map((fault) => fault.walk));
    return {
      kind: 'no_rail',
      sides: rails.map(({ walk, side }) => ({ walk, side })),
      fallM: worst.fallM,
      toGround: worst.toGround,
      fromM: worst.fromM,
      clause: clauseOf(worst.source),
      seen: seenOf(walks, ids),
    };
  }
  const unknown = faults.filter(
    (fault): fault is NoRule => fault.kind === 'no_rule' && !hidden.has(ruleKey(fault.walk)),
  );
  if (unknown.length > 0) {
    const ids = new Set(unknown.map((fault) => fault.walk));
    return {
      kind: 'no_rule',
      walks: [...ids],
      fallM: highest(unknown).fallM,
      seen: seenOf(walks, ids),
    };
  }
  if (walks.some((walk) => walk.kind === 'raised' && walk.fix === 'legs'))
    return { kind: 'legs', code: code === null ? null : (code.split(' ')[0] ?? code) };
  return null;
}
