import type { BomLeft, CountedStep } from '@raylinea/domain';
import type { FaultShown } from './wiring-parts-shown';

/** What a person must know of a step before they trust the count. */
export type ResultNote =
  /** Panels that no longer fit where they stand: they are counted all the same. */
  | { readonly kind: 'unfit'; readonly step: 'panels'; readonly count: number }
  /** Rows held in a way their roof does not take: put right in the Structure step, where the roof takes a frame at all. */
  | { readonly kind: 'hold'; readonly step: 'structure'; readonly count: number }
  /** What the Structure step's own dot counts: faults, and what nobody has said yet. */
  | { readonly kind: 'to_check'; readonly step: 'structure'; readonly count: number }
  /** The Wiring step holds its way on for these. */
  | { readonly kind: 'faults'; readonly step: 'wiring'; readonly count: number }
  /** The warnings of the site that a person went past in the Wiring step: over the load, the meter, the phases. */
  | {
      readonly kind: 'site';
      readonly step: 'wiring';
      readonly faults: readonly [FaultShown, ...FaultShown[]];
    }
  | { readonly kind: 'failed'; readonly step: CountedStep; readonly retry: () => void }
  /** `also`: neither of the two is done, said in one line. */
  | { readonly kind: 'not_done'; readonly step: CountedStep; readonly also?: CountedStep }
  /** No line comes to the house: the year's kWh is what the panels can make, not what it uses. */
  | { readonly kind: 'no_meter'; readonly step: 'wiring' }
  /** Panels on no string. */
  | { readonly kind: 'free'; readonly step: 'wiring'; readonly count: number }
  /** What the step holds and no line of the BOM counts. */
  | { readonly kind: 'left'; readonly step: CountedStep; readonly left: readonly BomLeft[] };
