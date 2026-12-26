import type { WiringMarketFacts } from '@raylinea/domain';
import type { BomAsk } from '@raylinea/domain/studio-kernel';
import type { StepRead } from './step-read';
import type { WiringWorks } from './use-wiring-works';
import type { FaultShown } from './wiring-parts-shown';
import { redOf, siteWarnsOf } from './wiring-rest-of';

/** The wiring that stands as the Result step reads it. */
export interface WiringCounted {
  readonly wired: NonNullable<BomAsk['wired']>;
  /** What the Wiring step holds its way on for: the faults themselves, never the strings a change touched. */
  readonly red: number;
  /** What a person may go past, but must not forget: it is of the site, not of one inverter. */
  readonly warns: readonly FaultShown[];
  /** The panels on no string. */
  readonly free: number;
}

export function wiringReadFor(
  works: WiringWorks | null,
  wired: boolean,
  facts: WiringMarketFacts,
  retry: () => void,
): StepRead<WiringCounted> {
  if (!wired) return { kind: 'none' };
  if (works?.failed === true) return { kind: 'failed', retry };
  if (works === null || works.cables === null || works.worked === null) return { kind: 'making' };
  const { wiring, read, cables, worked, coming } = works;
  return {
    kind: 'made',
    value: {
      wired: { wiring, read, cables, worked, facts },
      red: redOf(works),
      warns: siteWarnsOf(works),
      free: read.free.length,
    },
    coming,
  };
}
