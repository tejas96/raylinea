import { madeAtOf } from './drawing-ask';
import type { SteelAsked } from './drawing-loads-seen';
import type { DrawingAsk } from './drawing-set';
import { type StepsAsk, steelWorkedOf } from './steps-worked';

/** A design as the files for other programs read it, with its steel worked out; `steel` is `null` where it has none. */
export interface ProgramAsk extends Pick<DrawingAsk, 'document' | 'facts' | 'latitude'> {
  readonly steel: Pick<SteelAsked, 'made' | 'madeAt'> | null;
}

export function programAskOf(of: Omit<StepsAsk, 'rules' | 'supplyPhase'>): ProgramAsk {
  const { document, facts, latitude } = of;
  const worked = steelWorkedOf(of);
  const steel = worked && { made: worked.made, madeAt: madeAtOf(document) };
  return { document, facts, latitude, steel };
}
