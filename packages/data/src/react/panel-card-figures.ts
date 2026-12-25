import {
  kwBeside,
  kwpShown,
  type PanelLayout,
  type PanelLie,
  type PanelNeed,
  type PanelsYear,
  type PanelWant,
  panelTicksOf,
} from '@raylinea/domain';
import type { CardInput } from './panel-card-input';
import { countedOf, coverOf } from './panel-card-of';
import { energyOf } from './panel-card-tiles';
import type { PanelCardView } from './panel-card-view';
import type { CardAsks } from './use-card-asks';
import type { LayoutRead } from './use-panel-layouts';

/** What stands beside the card's own count: the other roofs, and what kept rows differ in size. */
export const besideOf = ({ standing }: CardInput, { kept }: CardAsks): PanelsYear => ({
  ...standing,
  kw: standing.kw + kept.offKw,
});

/** The picked layout and the number of its panels on offer, as far as they are known. */
export interface Counted {
  readonly reads: readonly { readonly lie: PanelLie; readonly layout: LayoutRead }[];
  readonly layout: PanelLayout | null;
  readonly want: PanelWant | null;
  readonly watt: number;
  readonly perPanel: number | null;
  readonly fits: number;
  readonly count: number;
  /** The number the same want comes to on another layout. */
  readonly countOn: (layout: PanelLayout) => number;
  readonly need: PanelNeed;
}

/** The numbers of the card: how many, what size, what it makes, and what that does for the customer. */
export function figuresIn(
  input: CardInput,
  asks: CardAsks,
  { layout, want, watt, fits, perPanel, count, need }: Counted,
): Pick<
  PanelCardView,
  | 'count'
  | 'least'
  | 'leastKwp'
  | 'fits'
  | 'ticks'
  | 'typing'
  | 'typedKwp'
  | 'fitsKwp'
  | 'kwp'
  | 'kwh'
  | 'energyComing'
  | 'covers'
> {
  const { sun, facts, subject, state, standing } = input;
  const { offKw } = asks.kept;
  const kw = kwBeside(count, watt, offKw);
  const kwp = kwpShown(kw);
  const fitsKwp = kwpShown(kwBeside(fits, watt, offKw));
  const least = layout?.kept ?? 0;
  const kwh = layout === null ? null : energyOf(layout, count, perPanel);
  const together = kwh === null || standing.kwh === null ? null : kwh + standing.kwh;
  // With no bill and no load the offer opened on the first count that reaches the incentive's size.
  const reaches = need.monthlyUnitsKwh === null && need.loadKw === null;
  return {
    ...{ count, fits, fitsKwp, kwp, kwh, typing: state.card.typing },
    least: Math.max(1, least),
    leastKwp: least === 0 ? 0 : kwpShown(kwBeside(least, watt, offKw)),
    typedKwp: want?.from === 'typed' ? Math.min(want.kwp, fitsKwp) : kwp,
    ticks:
      layout === null
        ? []
        : panelTicksOf(
            need,
            countedOf(layout, watt, perPanel, besideOf(input, asks)),
            facts.loadRaise,
            reaches,
          ),
    energyComing: sun.coming && perPanel === null,
    covers: coverOf(subject, need, kw + standing.kw, together, count === fits),
  };
}
