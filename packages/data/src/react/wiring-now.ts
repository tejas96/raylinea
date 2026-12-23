import type {
  History,
  StudioDocument,
  StudioWiring,
  WiringRules,
  WiringStepEvent,
  WiringStepState,
} from '@raylinea/domain';
import type { PanelsCommit } from './panels-commit';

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
