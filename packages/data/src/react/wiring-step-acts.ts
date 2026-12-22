import {
  type BoxId,
  boxTakenAway,
  type RenewFor,
  type StringId,
  type StudioDocument,
  type StudioWiring,
} from '@raylinea/domain';
import type { useSupplySave } from './use-supply-save';
import type { WiringShare } from './use-wiring-share';
import { type WiringActs, wiringChange } from './wiring-now';
import type { WiringFootShown, WiringMoves } from './wiring-screen-view';

type StepActs = Pick<
  WiringMoves,
  | 'choose'
  | 'renew'
  | 'closeOffer'
  | 'pick'
  | 'use'
  | 'phase'
  | 'phaseLater'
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
> & { readonly freeShare: (how: 'more' | 'bigger') => void };

/**
 * The acts of the offer and of a new share of the roof (`T-M05-006`). Strings a person made themself are
 * never taken by one in silence: the act waits while a card asks which stay (`renew`).
 */
export function wiringStepActs(input: {
  readonly acts: WiringActs;
  readonly document: StudioDocument | null;
  /** The design an offer for fewer panels leaves; `null`: every panel stays. */
  readonly fewer: StudioDocument | null;
  /** The offer a yes saves; `null` while it is worked out. */
  readonly laid: StudioWiring | null;
  readonly offering: boolean;
  readonly share: WiringShare;
  readonly supply: ReturnType<typeof useSupplySave>;
  /** The strings a person made or changed. */
  readonly hand: readonly StringId[];
  readonly foot: WiringFootShown | null;
  readonly weatherAgain: (() => void) | null;
  readonly letGo: () => void;
}): StepActs {
  const { acts, document, fewer, laid, offering, share, supply, hand, foot, letGo } = input;
  const { dispatch, commit, state, rules } = acts;
  const boxes = document?.wiring?.boxes ?? [];
  const run = (then: RenewFor, stays: readonly StringId[]) => {
    // A new offer keeps nothing; with strings that stay, the inverters stay too.
    if (then.to === 'offer' && stays.length === 0) dispatch({ type: 'renew' });
    else share.run(then.to === 'offer' ? { to: 'share' } : then, stays);
  };
  const asked = (then: RenewFor) => {
    if (hand.length > 0) dispatch({ type: 'over', foot: { kind: 'renew', then } });
    else run(then, []);
  };
  const model = (key: string, count: number, one: BoxId | null) =>
    asked({ to: 'model', key, count, one });
  const over = state.feet.at(-1);
  return {
    choose: () => dispatch({ type: 'choose' }),
    renew: () => asked({ to: 'offer' }),
    closeOffer: () => dispatch({ type: 'offer_closed' }),
    pick: (pick) => dispatch({ type: 'pick', pick }),
    use: () => {
      if (laid === null) return;
      const done = commit((now) =>
        // The offer is of the design it was made on: a change since then makes a new one first.
        now.panels !== document?.panels || now.wiring !== document?.wiring
          ? now
          : { ...now, ...(fewer === null ? {} : { ...fewer }), wiring: laid },
      );
      if (done) dispatch({ type: 'taken' });
    },
    phase: (phases) => supply.tell({ supplyPhase: phases === 1 ? 'single' : 'three' }),
    phaseLater: () => dispatch({ type: 'phase_later' }),
    phaseAsk: () => dispatch({ type: 'phase_asked' }),
    retry: () => {
      input.weatherAgain?.();
      dispatch({ type: 'retry' });
    },
    close: () => {
      letGo();
      dispatch({ type: 'close' });
    },
    count: (count) => asked({ to: 'count', count }),
    keepSize: (key) => model(key, boxes.length, null),
    shareEvenly: () => asked({ to: 'share' }),
    model: (key) => {
      if (foot?.kind !== 'models' || over?.kind !== 'models') return;
      const row = foot.models?.find((each) => each.key === key);
      if (row === undefined || !row.fits) return;
      if (offering) dispatch({ type: 'pick', pick: { key, count: row.count } });
      else {
        dispatch({ type: 'close' });
        model(key, over.one === null ? row.count : 1, over.one);
      }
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
    freeShare: (how) => {
      if (foot?.kind !== 'free') return;
      const { bigger } = foot.free;
      dispatch({ type: 'close' });
      if (how === 'more') asked({ to: 'count', count: boxes.length + 1 });
      else if (bigger !== null) model(bigger.key, bigger.count, null);
    },
    fitPhases: (how) => {
      if (how === 'three') supply.tell({ supplyPhase: 'three' });
      else if (foot?.kind === 'phases' && foot.phases.stay !== null) {
        dispatch({ type: 'fewer', panels: foot.phases.stay });
      }
    },
    fitLoad: (how) => {
      if (foot?.kind !== 'load') return;
      if (how === 'ask') supply.tell({ sanctionedLoadKw: foot.load.askKw });
      else if (foot.load.stay !== null) dispatch({ type: 'fewer', panels: foot.load.stay });
    },
    renewKeep: (keep) => {
      if (over?.kind !== 'renew') return;
      dispatch({ type: 'close' });
      run(over.then, keep ? hand : []);
    },
    leave: () => {
      letGo();
      dispatch({ type: 'leave' });
    },
  };
}
