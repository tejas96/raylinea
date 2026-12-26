import {
  emptyFilled,
  endsSwapped,
  freeJoined,
  type GroundUnderRow,
  onMeter,
  type PanelAt,
  panelsLeftOut,
  panelsTakenOut,
  type StringId,
  type StringOnBox,
  type StudioWiring,
  stringFixed,
  stringMadeAt,
  stringPainted,
  stringStepped,
  stringTaken,
  wiringReadOf,
} from '@raylinea/domain';
import { aKey } from '../client/creation-key';
import { type WiringActs, wiringChange } from './wiring-now';
import type { WiringMoves } from './wiring-screen-view';

type StringActs = Pick<
  WiringMoves,
  'step' | 'fixString' | 'paint' | 'take' | 'makeHere' | 'swapEnds'
>;

/** What a hand does to the strings: each press, each stroke of a finger is one Undo step. */
export function wiringStringActs(
  acts: WiringActs & {
    readonly inHand: StringId | null;
    readonly place: StringOnBox | null;
    /** The wiring a finger still changes: shown, and saved when it lets go. */
    readonly hold: (wiring: StudioWiring | null) => void;
  },
): StringActs {
  const { inHand, place, rules, dispatch } = acts;
  const wiringNow = () => acts.latest.current?.present ?? null;
  return {
    step: (by) => {
      if (inHand === null) return;
      wiringChange(acts, (wiring, document) => {
        const { free } = wiringReadOf(document, wiring, rules);
        return stringStepped(document, wiring, inHand, by, free, rules);
      });
    },
    fixString: () => {
      if (inHand === null) return;
      wiringChange(acts, (wiring, document) => {
        const { free } = wiringReadOf(document, wiring, rules);
        return stringFixed(document, wiring, inHand, free, rules)?.wiring ?? null;
      });
    },
    paint: (panels, on, done) => {
      const document = wiringNow();
      if (inHand === null || document?.wiring === undefined) return;
      if (panels.length === 0) {
        acts.hold(null);
        return;
      }
      const next = stringPainted(
        document,
        onMeter(document.wiring, acts.phases),
        inHand,
        panels,
        on,
        rules,
      );
      acts.hold(done ? null : next);
      if (done) wiringChange(acts, () => next);
    },
    take: (string) => {
      if (place === null) return;
      const done = wiringChange(acts, (wiring, document) =>
        stringTaken(document, wiring, string, place, rules),
      );
      if (done) dispatch({ type: 'close' });
    },
    makeHere: () => {
      if (place === null) return;
      const done = wiringChange(acts, (wiring, document) => {
        const { free } = wiringReadOf(document, wiring, rules);
        return stringMadeAt(document, wiring, place, free, rules)?.wiring ?? null;
      });
      if (done) dispatch({ type: 'close' });
    },
    swapEnds: (string) => {
      wiringChange(acts, (wiring) => endsSwapped(wiring, string));
    },
  };
}

/** *Leave it*, *Join it*, *Use inverter 2* and *Take it away* for the panels on no string. */
export function freeActs(
  acts: WiringActs,
  free: readonly PanelAt[],
  groundUnder: GroundUnderRow,
): Readonly<Record<'join' | 'empty' | 'leave' | 'away', () => void>> {
  const { commit, dispatch, rules } = acts;
  const done = (changed: boolean) => {
    if (changed) dispatch({ type: 'close' });
  };
  return {
    join: () =>
      done(
        wiringChange(
          acts,
          (wiring, document) => freeJoined(document, wiring, free, rules)?.wiring ?? null,
        ),
      ),
    empty: () =>
      done(
        wiringChange(
          acts,
          (wiring, document) => emptyFilled(document, wiring, free, rules)?.wiring ?? null,
        ),
      ),
    leave: () =>
      done(wiringChange(acts, (wiring, document) => panelsLeftOut(document, wiring, free))),
    away: () => {
      const faults = free.map(({ row, cell }) => ({ row, cell, why: 'row' as const }));
      done(commit((now) => panelsTakenOut(now, faults, groundUnder, aKey, rules)));
    },
  };
}
