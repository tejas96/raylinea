import {
  type History,
  onMeter,
  type StudioDocument,
  type StudioWiring,
  type WiringRules,
  type WiringStepEvent,
  type WiringStepState,
} from '@raylinea/domain';
import type { PanelsCommit } from './panels-commit';

/** What the step's acts work with. */
export interface WiringActs {
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly state: WiringStepState;
  readonly dispatch: (event: WiringStepEvent) => void;
  readonly commit: PanelsCommit;
  readonly rules: WiringRules;
  /** The phases of the site's meter; `null` while nobody told them. */
  readonly phases: 1 | 3 | null;
}

/** One change of the wiring that stands; `null` from `make` changes nothing. */
export const wiringChange = (
  { commit, phases }: Pick<WiringActs, 'commit' | 'phases'>,
  make: (wiring: StudioWiring, document: StudioDocument, rules: WiringRules) => StudioWiring | null,
): boolean =>
  commit((now, rules) => {
    if (now.wiring === undefined) return now;
    const wiring = onMeter(now.wiring, phases);
    const next = make(wiring, now, rules);
    return next === null || next === wiring ? now : { ...now, wiring: next };
  });
