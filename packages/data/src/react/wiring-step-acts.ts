import {
  type BoxId,
  boxTakenAway,
  type RenewFor,
  type StringId,
  type StudioDocument,
  type StudioWiring,
  shadeLeft,
  stringAlone,
  type WiringFoot,
} from '@raylinea/domain';
import type { useSupplySave } from './use-supply-save';
import type { WiringShare } from './use-wiring-share';
import { type WiringActs, wiringChange } from './wiring-now';
import type { ModelRow } from './wiring-offer-shown';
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
  | 'shadePut'
> & { readonly freeShare: (how: 'more' | 'bigger') => void };

/** The one in use is kept as it stands: of all of them, only where there is no second size to replace. */
const staysAsIs = (row: ModelRow, one: BoxId | null, wiring: StudioWiring | null): boolean =>
  row.fits && row.inUse && (one !== null || wiring?.models.length === 1);

/**
 * The acts of the offer and of a new share of the roof (`T-M05-006`). Strings a person made themself are
 * never taken by one in silence: the act waits while a card asks which stay (`renew`), or for an offer with
 * fewer panels, whether they go.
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
  /** The same part as the step holds it: × closes it. */
  readonly top: WiringFoot | null;
  readonly weatherAgain: (() => void) | null;
  readonly modelsAgain: (() => void) | null;
  readonly letGo: () => void;
}): StepActs {
  const { acts, document, fewer, laid, offering, share, supply, hand, foot, letGo } = input;
  const { dispatch, commit, state, rules } = acts;
  const boxes = document?.wiring?.boxes ?? [];
  const run = (then: RenewFor, stays: readonly StringId[]) => {
    // A new offer keeps nothing; with strings that stay, the inverters stay too.
    if (then.to === 'fewer' || (then.to === 'offer' && stays.length === 0)) {
      // *Try again* is of the offer from here on, not of a share that failed before it.
      share.forget();
      dispatch({ type: 'renew' });
      if (then.to === 'fewer') dispatch({ type: 'fewer', panels: then.panels });
    } else share.run(then.to === 'offer' ? { to: 'share' } : then, stays);
  };
  const asked = (then: RenewFor) => {
    if (hand.length > 0) dispatch({ type: 'over', foot: { kind: 'renew', then } });
    else run(then, []);
  };
  const model = (key: string, count: number, one: BoxId | null) =>
    asked({ to: 'model', key, count, one });
  /** An offer that leaves panels off the roof: of the one that stands, its strings are asked about already. */
  const fewerThan = (panels: number) => {
    if (offering) dispatch({ type: 'fewer', panels });
    else asked({ to: 'fewer', panels });
  };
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
    phase: (phases) => {
      if (foot?.kind === 'meter' && foot.now === phases) dispatch({ type: 'close' });
      else supply.tell({ supplyPhase: phases === 1 ? 'single' : 'three' });
    },
    phaseLater: () => dispatch({ type: 'phase_later' }),
    phaseAsk: () => dispatch({ type: 'phase_asked' }),
    retry: () => {
      input.weatherAgain?.();
      input.modelsAgain?.();
      share.again();
      dispatch({ type: 'retry' });
    },
    close: () => {
      letGo();
      share.forget();
      supply.forget();
      // In the offer's own place there is nothing under it: the offer closes with it.
      const inOffer = foot?.kind === 'phases' && foot.inOffer;
      dispatch(inOffer ? { type: 'offer_closed' } : { type: 'close', foot: input.top });
    },
    count: (count) => {
      // From the card of the only one: the card of all shows both, and says which size fits the two.
      if (foot?.kind === 'box') dispatch({ type: 'open', foot: { kind: 'boxes' } });
      asked({ to: 'count', count });
    },
    keepSize: (key) => model(key, boxes.length, null),
    shareEvenly: () => asked({ to: 'share' }),
    model: (key) => {
      if (foot?.kind !== 'models' || over?.kind !== 'models') return;
      const row = foot.models?.find((each) => each.key === key);
      if (row === undefined || !row.fits) return;
      if (offering) {
        dispatch({ type: 'pick', pick: { key, count: row.count } });
        return;
      }
      dispatch({ type: 'close' });
      if (!staysAsIs(row, over.one, document?.wiring ?? null)) {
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
    shadePut: (how) => {
      if (foot?.kind !== 'shade') return;
      const { string, more } = foot.shade;
      dispatch({ type: 'close' });
      if (how === 'more' && more !== null) asked({ to: 'count', count: more.count });
      else if (how === 'own') {
        wiringChange(acts, (wiring, now) => stringAlone(now, wiring, string.id, rules));
      } else wiringChange(acts, (wiring) => shadeLeft(wiring, string.id));
    },
    freeShare: (how) => {
      if (foot?.kind !== 'free') return;
      const { bigger } = foot.free;
      dispatch({ type: 'close' });
      if (how === 'more') asked({ to: 'count', count: boxes.length + 1, same: true });
      else if (bigger !== null) model(bigger.key, bigger.count, null);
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
      run(over.then, keep ? hand : []);
    },
    leave: () => {
      letGo();
      dispatch({ type: 'leave' });
    },
  };
}
