import type { SkyGround } from '@raylinea/contracts';
import type { Coordinate, DesignMount } from '@raylinea/domain';

/**
 * Where a site's ground plan comes from (the owner's plan of 11 Dec 2026): addresses
 * the browser loads from the provider itself. `setUp` is false where no provider is configured;
 * `groundAt` REJECTS when the provider does not answer, and answers `null` when it holds no
 * picture of the place. We store none of it: only the browser keeps the pictures, for the 24 hours
 * the provider allows. The pictures of a design's house, taken over it for its proposal, are stored:
 * a proposal that was sent keeps showing them.
 */
export interface SkyGroundSource {
  readonly setUp: boolean;
  groundAt(pin: Coordinate, mount: DesignMount, now: number): Promise<SkyGround | null>;
}

export const SKY_GROUND_SOURCE = Symbol('SKY_GROUND_SOURCE');
