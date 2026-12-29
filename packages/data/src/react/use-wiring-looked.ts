'use client';
import {
  NIGHT_HOURS,
  onMeter,
  type StudioDocument,
  type StudioWiring,
  type WiringFoot,
  type WiringStepState,
} from '@raylinea/domain';
import type { WiringLegs } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import type { InverterOffered } from './inverter-kind-of';
import type { PanelGround } from './use-panel-design';
import {
  type BatteryLooked,
  batteryLookedOf,
  useWiringBattery,
  type WiringBatteryRead,
} from './use-wiring-battery';
import type { WiringFacts } from './use-wiring-facts';
import {
  offeredWiring,
  useOfferedModels,
  useWiringOffer,
  type WiringOfferRead,
} from './use-wiring-offer';
import { useWiringWorks, type WiringWorks } from './use-wiring-works';

/** Nobody said which meter it is: most of the sites that take an inverter of ours have 3 phases. */
const PHASES_ELSE = 3;

/** The battery of an offer off the grid: on its first inverter, for a night at least. */
const aloneLookedOf = (
  alone: boolean,
  laid: StudioWiring | null,
  pick: WiringStepState['battery'],
): BatteryLooked | null => {
  const box = laid?.boxes[0]?.id;
  if (!alone || box === undefined) return null;
  return { box, pick, leastHours: NIGHT_HOURS, swaps: false };
};

/** The wiring on the screen: what a finger still changes, the offer looked at, or the design's own. */
function useWiringShown(input: {
  readonly document: StudioDocument | null;
  readonly offering: boolean;
  /** The offer looked at with the battery of a house off the grid, or what stands with the one looked at. */
  readonly laid: StudioWiring | null;
  readonly facts: WiringFacts;
  readonly held: StudioWiring | null;
  readonly ground: PanelGround | null;
  readonly legs: WiringLegs | null;
  readonly state: WiringStepState;
}): { readonly settled: StudioWiring | null; readonly works: WiringWorks | null } {
  const { document, offering, laid: settled, facts, held, ground, legs, state } = input;
  const works = useWiringWorks({
    document: offering ? (facts.fewer ?? document) : document,
    ...{ wiring: settled, held },
    ...{ ground, legs, on: facts.on, supply: facts.supply, shades: facts.shades },
    ...{ rules: facts.rules, tries: state.tries },
  });
  return { settled, works };
}

/** What a person looks at in the Wiring step, before any yes. */
export interface WiringLooked {
  /** The inverters to offer; off the grid only those that run a house with a battery. */
  readonly models: readonly InverterOffered[] | null;
  /** Reads the catalog once more, after that failed. */
  readonly modelsAgain: (() => void) | null;
  readonly offer: WiringOfferRead;
  /** What a yes to the offer saves; `null` while it is worked out. */
  readonly laid: StudioWiring | null;
  readonly battery: WiringBatteryRead;
  /** An offer for a house that no line comes to: its battery goes with it. */
  readonly alone: boolean;
  /** The wiring on the screen, and what a finger still changes of it worked out. */
  readonly settled: StudioWiring | null;
  readonly works: WiringWorks | null;
}

/** The offer or the wiring that stands, with the battery a person looks at. */
export function useWiringLooked(input: {
  readonly document: StudioDocument | null;
  readonly offering: boolean;
  readonly facts: WiringFacts;
  readonly foot: WiringFoot | null;
  readonly held: StudioWiring | null;
  readonly ground: PanelGround | null;
  readonly legs: WiringLegs | null;
  readonly state: WiringStepState;
}): WiringLooked {
  const { document, offering, facts, foot, ground, legs, state } = input;
  const phases = facts.supply.phases ?? PHASES_ELSE;
  const alone = offering && facts.offGrid;
  const { models, again } = useOfferedModels(facts.models, alone, phases);
  const offer = useWiringOffer({ ground, on: facts.offerOn, models, state });
  const own = document?.wiring ?? null;
  const told = facts.supply.phases;
  const stood = useMemo(() => own && onMeter(own, told), [own, told]);
  const held = useMemo(() => input.held && onMeter(input.held, told), [input.held, told]);
  const stands = offering ? offeredWiring(offer) : stood;
  const looked = useMemo(
    () => (offering ? aloneLookedOf(alone, stands, state.battery) : batteryLookedOf(foot)),
    [offering, alone, stands, state.battery, foot],
  );
  const battery = useWiringBattery({
    ...{ looked, wiring: stands, on: offering ? facts.offerOn : facts.shareOn, ground },
    ...{ models: facts.models, phases, tries: state.tries },
  });
  const shown = useWiringShown({
    ...{ document, offering, laid: battery.draft ?? stands, facts, held, ground, legs, state },
  });
  const laid = offer.coming || (alone && battery.draft === null) ? null : shown.settled;
  const modelsAgain = facts.modelsAgain ?? again;
  return { models, modelsAgain, offer, laid, battery, alone, ...shown };
}
