import type {
  History,
  StudioDocument,
  StudioWiring,
  WiringRules,
  WiringStepEvent,
  WiringStepState,
} from '@raylinea/domain';
import type { InverterOffered } from './inverter-kind-of';
import type { PanelsCommit } from './panels-commit';
import type { WiringWorks } from './use-wiring-works';

/** What the parts of the Wiring step share: the design, its wiring worked out, and the step's own state. */
export interface WiringNow {
  readonly document: StudioDocument;
  /** The wiring on the screen with all that is worked out of it; `null` with none. */
  readonly works: WiringWorks | null;
  readonly state: WiringStepState;
  readonly models: readonly InverterOffered[] | null;
  readonly rules: WiringRules;
}

/** What the step's acts work with. */
export interface WiringActs {
  readonly latest: { readonly current: History<StudioDocument> | null };
  readonly state: WiringStepState;
  readonly dispatch: (event: WiringStepEvent) => void;
  readonly commit: PanelsCommit;
  readonly rules: WiringRules;
}

/** One change of the wiring that stands; `null` from `make` changes nothing. */
export const wiringChange = (
  { commit }: Pick<WiringActs, 'commit'>,
  make: (wiring: StudioWiring, document: StudioDocument, rules: WiringRules) => StudioWiring | null,
): boolean =>
  commit((now, rules) => {
    const next = now.wiring === undefined ? null : make(now.wiring, now, rules);
    return next === null || next === now.wiring ? now : { ...now, wiring: next };
  });
