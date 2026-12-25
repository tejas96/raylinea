import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { nameInLine } from './in-line';
import { listOf } from './list-of';
import { studioSteelHoldsWords } from './studio-steel-holds';

type T = Translator['t'];

/**
 * What another step says of the steel: a panel laid over a walkway asks first, in the
 * step where it was laid; a thing put in the Objects step that a leg now stands on is said there, with
 * *Look*. Never strong, safe, enough or passed.
 */
const WALK = {
  title: /*i18n*/ {
    id: '{count, plural, one {A panel now lies on walkway {walks}} other {Panels now lie on walkways {walks}}}',
  },
  why: /*i18n*/ {
    id: 'Move the walkway off the panels, or keep the panels and take out the walkway under them.',
  },
  stuck: /*i18n*/ {
    id: '{count, plural, one {# walkway has no free place near: moving it takes it out.} other {# walkways have no free place near: moving them takes them out.}}',
  },
  move: /*i18n*/ { id: 'Move the walkway' },
  keep: /*i18n*/ { id: 'Keep the panel' },
  /** An answer could not change the walkway: the question stays. */
  failed: /*i18n*/ { id: 'Could not change the walkway. Nothing is saved yet.' },
} as const;

const FEET = {
  legs: /*i18n*/ {
    id: '{count, plural, one {# leg now stands on the {thing}} other {# legs now stand on the {thing}}}',
  },
  hand: /*i18n*/ {
    id: '{count, plural, one {# leg you moved now stands on the {thing}} other {# legs you moved now stand on the {thing}}}',
  },
  /** Its own English: "Look" alone already means a design's look elsewhere. */
  look: /*i18n*/ { id: 'Look at the leg' },
  /** The steel could not be made to check the legs: nothing is known of them yet. */
  failed: /*i18n*/ { id: 'Could not check the legs near the {thing}' },
} as const;

export function studioSteelAskWords(t: T) {
  return {
    walk: {
      /** "A panel now lies on walkway 2": the walkways by the numbers people know them by. */
      title: (numbers: readonly number[]) =>
        t(WALK.title, {
          count: numbers.length,
          walks: listOf(
            t,
            numbers.map((n) => assembled(String(n))),
          ),
        }),
      why: t(WALK.why),
      stuck: (count: number) => t(WALK.stuck, { count }),
      move: t(WALK.move),
      keep: t(WALK.keep),
      failed: t(WALK.failed),
    },
    feet: {
      /** "1 leg now stands on the water tank": `thing` is the thing's kind by its name. */
      line: (count: number, hand: boolean, thing: TranslatedText) =>
        t(hand ? FEET.hand : FEET.legs, { count, thing: nameInLine(thing) }),
      look: t(FEET.look),
      /** "Could not check the legs near the water tank": `thing` by its name. */
      failed: (thing: TranslatedText) => t(FEET.failed, { thing: nameInLine(thing) }),
    },
    /** Panels their roof does not hold, said in the Roof step. */
    held: studioSteelHoldsWords(t),
  };
}
