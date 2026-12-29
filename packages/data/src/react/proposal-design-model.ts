import type { DesignCardShown, DesignPriceShown } from '@raylinea/domain';

interface Taken {
  readonly onUse: () => void;
}
export type DesignPriceModel = DesignPriceShown<Taken>;

/** The design the proposal stands on, and what the proposal has from it. */
export interface DesignCardModel extends DesignCardShown<Taken> {
  readonly onOpen: () => void;
}
