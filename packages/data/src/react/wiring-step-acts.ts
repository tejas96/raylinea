import {
  type BoxId,
  boxTakenAway,
  optimisersOff,
  optimisersSet,
  type RenewFor,
  rowsRead,
  type StringId,
  type StudioDocument,
  type StudioWiring,
  shadeLeft,
  stringAlone,
  type WiringFoot,
} from '@raylinea/domain';
import type { SteelWorkGiven } from './steel-held-ask';
import type { useSupplySave } from './use-supply-save';
import type { WiringPartRead } from './use-wiring-optimisers';
import type { WiringShare } from './use-wiring-share';
import type { WiringWorks } from './use-wiring-works';
import { handTaken } from './wiring-bar-view';
import { type WiringActs, wiringChange } from './wiring-now';
import type { ModelRow } from './wiring-offer-shown';
import type { WiringFootShown, WiringMoves } from './wiring-screen-view';
import { batteriesTaken, handStaying } from './wiring-share-ask';

type StepActs = Pick<
  WiringMoves,
  | 'choose'
  | 'renew'
  | 'closeOffer'
  | 'pick'
  | 'use'
  | 'phase'
  | 'phaseAsk'
  | 'retry'
  | 'close'
  | 'count'
  | 'keepSize'
  | 'shareEvenly'
  | 'model'
  | 'remove'
  | 'fitPhases'
  | 'fitLoad'
  | 'renewKeep'
  | 'leave'
  | 'shadePut'
  | 'shutOff'
  | 'partsOff'
> & { readonly freeShare: (how: 'more' | 'bigger' | 'small') => void };

/**
 * The one in use is kept as it stands: of all of them, only where there is no second size to replace. Small
 * ones that stand beside an inverter never take its place by a press on their own row.
 */
function staysAsIs(row: ModelRow, one: BoxId | null, wiring: StudioWiring | null): boolean {
  if (!row.fits || !row.inUse || wiring === null) return false;
  const beside = row.lines !== null && wiring.boxes.length > 0;
  return one !== null || beside || wiring.models.length === 1;
}

/**
 * The acts of the offer and of a new share of the roof. Strings a person made themself are
 * never taken by one in silence: the act waits while a card asks which stay (`renew`), and an offer with
 * fewer panels names those that go.
 */
export function wiringStepActs(input: {
  readonly acts: WiringActs;
  readonly document: StudioDocument | null;
  /** The design an offer for fewer panels leaves; `null`: every panel stays. */
  readonly fewer: StudioDocument | null;
  /** What its card named of a person's own work, which goes with the yes. */
  readonly given: SteelWorkGiven;
  /** The offer a yes saves; `null` while it is worked out. */
  readonly laid: StudioWiring | null;
  readonly offering: boolean;
  readonly share: WiringShare;
  readonly supply: ReturnType<typeof useSupplySave>;
  /** The part of the catalog for the panels that the card at the foot is about. */
  readonly part: WiringPartRead;
  readonly foot: WiringFootShown | null;
  /** The same part as the step holds it: × closes it. */
  readonly top: WiringFoot | null;
  /** The wiring on the screen. */
  readonly works: WiringWorks | null;
  /** What *Try again* reads once more: each that failed. */
  readonly again: readonly ((() => void) | null)[];
  readonly letGo: () => void;
}): StepActs {
  const { acts, document, fewer, laid, offering, share, supply, foot, letGo } = input;
  const { dispatch, commit, state, rules } = acts;
  const wiring = document?.wiring ?? null;
  const boxes = wiring?.boxes ?? [];
  const anew = () => {
    // *Try again* is of the offer from here on, not of a share that failed before it.
    share.forget();
    dispatch({ type: 'renew' });
  };
  const run = (then: RenewFor, stays: readonly StringId[]) => {
    // A new offer keeps nothing; with strings that stay, the inverters stay too.
    if (then.to === 'offer' && stays.length === 0) {
      anew();
      if (then.onMeter) dispatch({ type: 'off_grid', offGrid: false });
    } else share.run(then.to === 'offer' ? { to: 'share' } : then, stays);
  };
  const asked = (then: RenewFor) => {
    if (handTaken(wiring, then).length > 0 || batteriesTaken(wiring, then, false).length > 0) {
      dispatch({ type: 'over', foot: { kind: 'renew', then } });
    } else run(then, []);
  };
  const model = (key: string, count: number, one: BoxId | null) =>
    asked({ to: 'model', key, count, one });
  /** An offer that leaves panels off the roof: its card names what goes of a person's own, before its yes. */
  const fewerThan = (panels: number) => {
    if (!offering) anew();
    dispatch({ type: 'fewer', panels });
  };
  const over = state.feet.at(-1);
  /** Another model of the list for the whole roof, or for one inverter of several. */
  const changeTo = (row: ModelRow & { readonly fits: true }, one: BoxId | null) => {
    const { key, count, lines } = row;
    dispatch({ type: 'close' });
    if (staysAsIs(row, one, wiring)) return;
    if (lines !== null) asked({ to: 'small', key, free: false });
    else model(key, one === null ? count : 1, one);
  };
  /** The part found goes under its panels. */
  const partPut = (): boolean => {
    const { found } = input.part;
    if (found === null) return false;
    return wiringChange(acts, (wiring, { panels }) =>
      optimisersSet(wiring, found.part, found.panels, rowsRead(panels?.rows ?? [])),
    );
  };
  return {
    choose: () => dispatch({ type: 'choose' }),
    renew: () => {
      // The list of strings says it where nothing came of it; the card of one string does not.
      if (foot?.kind === 'string') dispatch({ type: 'open', foot: { kind: 'strings' } });
      asked({ to: 'offer' });
    },
    closeOffer: () => dispatch({ type: 'offer_closed' }),
    pick: (pick) => dispatch({ type: 'pick', pick }),
    use: () => {
      if (laid === null) return;
      const done = commit(
        (now) =>
          // The offer is of the design it was made on: a change since then makes a new one first.
          now.panels !== document?.panels || now.wiring !== document?.wiring
            ? now
            : { ...now, ...(fewer === null ? {} : { ...fewer }), wiring: laid },
        input.given,
      );
      if (done) dispatch({ type: 'taken' });
    },
    phase: (phases) => {
      const now = foot?.kind === 'meter' ? foot.now : null;
      // Told of a house that was wired without one: its wiring is offered anew, for that meter.
      const joins = !offering && wiring?.grid === 'none';
      const after = joins ? () => asked({ to: 'offer', onMeter: true }) : null;
      if (now !== phases) supply.tell({ supplyPhase: phases === 1 ? 'single' : 'three' }, after);
      else if (after === null) dispatch({ type: 'close' });
      else after();
    },
    phaseAsk: () => dispatch({ type: 'phase_asked' }),
    retry: () => {
      for (const read of input.again) read?.();
      share.again();
      dispatch({ type: 'retry' });
    },
    close: () => {
      letGo();
      share.forget();
      supply.forget();
      // In the offer's own place there is nothing under it: the offer closes with it, or guesses the meter.
      const { top } = input;
      if (top === null && foot?.kind === 'meter') dispatch({ type: 'phase_later' });
      else if (foot?.kind === 'phases' && foot.inOffer) dispatch({ type: 'offer_closed' });
      else dispatch({ type: 'close', foot: top });
    },
    count: (count) => {
      // From the card of the only one: the card of all shows both, and says which size fits the two.
      if (foot?.kind === 'box') dispatch({ type: 'open', foot: { kind: 'boxes' } });
      asked({ to: 'count', count });
    },
    keepSize: (key) => model(key, boxes.length, null),
    shareEvenly: () => {
      // The card of all inverters waits for it and says what came of it.
      if (foot?.kind === 'remove') dispatch({ type: 'open', foot: { kind: 'boxes' } });
      asked({ to: 'share' });
    },
    model: (key) => {
      if (foot?.kind !== 'models' || over?.kind !== 'models') return;
      const row = foot.models?.find((each) => each.key === key);
      if (row?.fits !== true) return;
      if (offering) dispatch({ type: 'pick', pick: { key, count: row.count } });
      else changeTo(row, over.one);
    },
    remove: (how) => {
      if (foot?.kind !== 'remove') return;
      const { box, bigger } = foot.remove;
      dispatch({ type: 'close' });
      if (how === 'share') asked({ to: 'without', box });
      else if (how === 'bigger') {
        if (bigger !== null) model(bigger.key, 1, null);
      } else {
        wiringChange(acts, (wiring, now) => boxTakenAway(now, wiring, box, rules));
      }
    },
    shadePut: (how) => {
      if (foot?.kind !== 'shade') return;
      const { string, more } = foot.shade;
      if (how === 'parts') {
        if (partPut()) dispatch({ type: 'won', string: string.id });
        return;
      }
      dispatch({ type: 'close' });
      if (how === 'more' && more !== null) asked({ to: 'count', count: more.count });
      else if (how === 'own') {
        wiringChange(acts, (wiring, now) => stringAlone(now, wiring, string.id, rules));
      } else wiringChange(acts, (wiring) => shadeLeft(wiring, string.id));
    },
    partsOff: (string) => {
      wiringChange(acts, (wiring, { panels }) => {
        const its = wiring.strings.filter(({ id }) => id === string);
        return optimisersOff(wiring, its, rowsRead(panels?.rows ?? []));
      });
    },
    shutOff: (how) => {
      if (foot?.kind !== 'shut_off') return;
      const { small } = foot.shutOff;
      if (how === 'parts') {
        if (partPut()) dispatch({ type: 'rest' });
      } else if (small !== null) {
        dispatch({ type: 'close' });
        asked({ to: 'small', key: small, free: false });
      }
    },
    freeShare: (how) => {
      if (foot?.kind !== 'free') return;
      const { bigger, small } = foot.free;
      dispatch({ type: 'close' });
      // Every string stays as it is, so nobody is asked about the ones made by hand.
      if (how === 'small' && small !== null) run({ to: 'small', key: small, free: true }, []);
      if (how === 'more') asked({ to: 'count', count: boxes.length + 1, same: true });
      if (how === 'bigger' && bigger !== null) model(bigger.key, bigger.count, null);
    },
    fitPhases: (how) => {
      if (how === 'three') supply.tell({ supplyPhase: 'three' });
      else if (foot?.kind === 'phases' && foot.phases.stay !== null) {
        fewerThan(foot.phases.stay);
      }
    },
    fitLoad: (how) => {
      if (foot?.kind !== 'load') return;
      if (how === 'ask') supply.tell({ sanctionedLoadKw: foot.load.askKw });
      else if (foot.load.stay !== null) fewerThan(foot.load.stay);
    },
    renewKeep: (keep) => {
      if (over?.kind !== 'renew') return;
      dispatch({ type: 'close' });
      run(over.then, keep ? handStaying(wiring, over.then, input.works?.read ?? null) : []);
    },
    leave: () => {
      letGo();
      dispatch({ type: 'leave' });
    },
  };
}
