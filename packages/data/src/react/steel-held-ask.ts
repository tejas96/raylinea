import {
  type History,
  type LegBayRule,
  rowsTakenOf,
  type SteelLost,
  type StringId,
  type StudioDocument,
  steelHandsTakenBackOn,
  steelLostOf,
  steelWalksCoveredOf,
  stringsTakenBackOn,
  type WalksCovered,
  type WiringLost,
  type WiringRules,
  wiringLostOf,
} from '@raylinea/domain';
import { walkNumberOf } from './steel-walks-shown';

/** The questions a held change asks (`steel-held.ts`): what each names, their order, and their answers. */

/** A question a step asks of its own change: a leg taken out left a bay past the rule (`M17`). */
export interface SteelBayQuestion {
  readonly kind: 'bay';
  readonly bayM: number;
  readonly rule: LegBayRule;
}

/**
 * What a hand made that the card's yes gave up already, so nobody asks of it again: rows of steel (*Keep the
 * rows I changed* off, or legs that a card named), and strings that a card named.
 */
export interface SteelWorkGiven {
  readonly kind: 'given';
  readonly rows: ReadonlySet<string>;
  readonly strings: ReadonlySet<StringId>;
}

/** The design without what the yes gave up: it is neither kept nor asked of. */
export const withoutGiven = (
  document: StudioDocument,
  given: SteelWorkGiven | null,
): StudioDocument =>
  given === null
    ? document
    : stringsTakenBackOn(
        steelHandsTakenBackOn(document, (row) => given.rows.has(row)),
        given.strings,
      );

/** What a step says of its own change: a question it asks of it, or what its yes gave up already. */
export type SteelChangeSaid = SteelBayQuestion | SteelWorkGiven;

/**
 * What a held change asks: steel a hand changed would go, glass now lies over a walkway (`failed`:
 * an answer could not change the walkway), strings made by hand would break, or the step's own question.
 */
export type SteelHeldQuestion =
  | { readonly kind: 'lost'; readonly lost: SteelLost }
  | { readonly kind: 'walk'; readonly covered: WalksCovered; readonly failed: boolean }
  /**
   * Strings a person made that the change would break, and with them the legs a hand
   * set on rows that go: one question for both, since the two have one answer.
   */
  | {
      readonly kind: 'strings';
      readonly lost: readonly WiringLost[];
      readonly legs: SteelLost | null;
    }
  | SteelBayQuestion;

/** The question of steel a hand changed, as a step's foot shows it, and its answers. */
export interface SteelLostAsk {
  readonly lost: SteelLost;
  /** *Keep my legs*, or *Make it new* with `fresh`: saved with the change, one Undo step. */
  readonly answer: (fresh: boolean) => void;
  /** ×: the design as it was before the change; nothing was saved. */
  readonly back: () => void;
}

/** A panel laid over a walkway, as a step's foot shows it, and its answers. */
export interface SteelWalkAsk {
  /** The walkways under the new glass, by the numbers people know them by. */
  readonly numbers: readonly number[];
  /** Those with no free place near: *Move the walkway* takes them out. */
  readonly stuck: number;
  /** An answer could not change the walkway: the question stays, and says so. */
  readonly failed: boolean;
  /** *Move the walkway* (`true`) or *Keep the panel*: saved with the change, one Undo step. */
  readonly answer: (move: boolean) => void;
  /** ×: the design as it was before the change; nothing was saved. */
  readonly back: () => void;
}

/** A leg taken out left a bay past the rule (`M17`), as the step's foot shows it, and its answers. */
export interface SteelBayAsk {
  readonly bayM: number;
  readonly rule: LegBayRule;
  /** *Leave it so*: the change saved, one Undo step. */
  readonly leave: () => void;
  /** *Put the legs back*: the design as it was before the change; nothing was saved. */
  readonly back: () => void;
}

/** Strings made by hand that a change of the panels breaks (`E41`), as the step's foot shows it. */
export interface SteelStringsAsk {
  readonly lost: readonly WiringLost[];
  /** The legs set by hand that go with their row; `null` where none do. */
  readonly legs: SteelLost | null;
  /** How many rows the change takes away; 0 where it does more to the panels than that. */
  readonly rows: number;
  /** The design before the change, and with it. */
  readonly before: StudioDocument;
  readonly after: StudioDocument;
  /** *Take it away*: the change saved, one Undo step. */
  readonly leave: () => void;
  /** *Keep the row*: the design as it was before the change; nothing was saved. */
  readonly back: () => void;
}

/** What a step's foot asks while a change is held: by its kind. */
export type SteelHeldAsk =
  | ({ readonly kind: 'lost' } & SteelLostAsk)
  | ({ readonly kind: 'walk' } & SteelWalkAsk)
  | ({ readonly kind: 'strings' } & SteelStringsAsk)
  | ({ readonly kind: 'bay' } & SteelBayAsk);

/** The legs a hand set that go with their row: nothing of them is left to keep. */
function legsGone(before: StudioDocument, after: StudioDocument): SteelLost | null {
  const lost = steelLostOf(before, after);
  return lost === null || lost.why === 'changed' ? null : lost;
}

type Asks = (
  before: StudioDocument,
  after: StudioDocument,
  rules: WiringRules,
) => SteelHeldQuestion | null;

/** The questions of a change that name what another step made, in the order they are asked. */
const IN_ORDER: readonly { readonly kind: SteelHeldQuestion['kind']; readonly asks: Asks }[] = [
  {
    kind: 'lost',
    asks: (before, after, rules) => {
      const lost = steelLostOf(before, after);
      // Legs that go with their row, and strings with them, are one question: the strings' own.
      const withStrings = lost?.why !== 'changed' && wiringLostOf(before, after, rules).length > 0;
      return lost === null || withStrings ? null : { kind: 'lost', lost };
    },
  },
  {
    kind: 'strings',
    asks: (before, after, rules) => {
      const lost = wiringLostOf(before, after, rules);
      return lost.length === 0 ? null : { kind: 'strings', lost, legs: legsGone(before, after) };
    },
  },
  {
    kind: 'walk',
    asks: (before, after) => {
      const covered = steelWalksCoveredOf(before, after);
      return covered === null ? null : { kind: 'walk', covered, failed: false };
    },
  },
];

/**
 * What the change from `before` to `after` asks first: steel a hand changed, then strings made by hand,
 * then a covered walkway. `answered`: the one just answered, so only the ones after it ask.
 */
export function questionOf(
  before: StudioDocument,
  after: StudioDocument,
  rules: WiringRules,
  answered?: SteelHeldQuestion['kind'],
): SteelHeldQuestion | null {
  const from = IN_ORDER.findIndex(({ kind }) => kind === answered) + 1;
  for (const { asks } of IN_ORDER.slice(from)) {
    const question = asks(before, after, rules);
    if (question !== null) return question;
  }
  return null;
}

/** The question held, as the step's foot asks it. */
export function askOf(
  held: {
    readonly ask: SteelHeldQuestion;
    readonly before: History<StudioDocument>;
    readonly shown: History<StudioDocument>;
  },
  answer: (yes: boolean) => void,
  back: () => void,
): SteelHeldAsk {
  if (held.ask.kind === 'lost') return { kind: 'lost', lost: held.ask.lost, answer, back };
  if (held.ask.kind === 'bay') {
    const { bayM, rule } = held.ask;
    return { kind: 'bay', bayM, rule, leave: () => answer(true), back };
  }
  if (held.ask.kind === 'strings') {
    const [before, after] = [held.before.present, held.shown.present];
    const { lost, legs } = held.ask;
    const rows = rowsTakenOf(before, after);
    const leave = () => answer(true);
    return { kind: 'strings', lost, legs, rows, before, after, leave, back };
  }
  const { walks } = held.ask.covered;
  return {
    kind: 'walk',
    numbers: walks.map((walk) => walkNumberOf(walk.id)),
    stuck: walks.filter((walk) => !walk.moves).length,
    failed: held.ask.failed,
    answer,
    back,
  };
}
