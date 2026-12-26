import type { TranslatedText } from '@raylinea/contracts';

/* THE TOUCH TARGET AND THE VISIBLE PILL ARE TWO DIFFERENT RECTANGLES.

   All four parts appear unchanged on a 375px phone, so every one clears 44×44. Each control's
   target is 44px and the pill drawn inside it keeps its own height: scope 40 (the segmented
   control's segment), chip and sort 32. The filter circle is 50 across, above the floor. Where a
   pill is shorter, the difference is transparent padding owned by the target.

   This is expressed once, in the component, rather than left to twenty records screens to
   remember. Callers get the floor for free and cannot opt out of it. */

export interface FiltersButtonProps {
  onClick?: () => void;
  /** Number of active filters — shown as an accent counter. */
  count?: number;
  /** The circle's name and its title — *Filters*. */
  label: TranslatedText;
  /**
   * The circle's whole spoken name while `count` is above zero — *Filters, 3 active*. The circle
   * has no words and the counter is a bare number, so the name must say what the number counts.
   */
  activeLabel: (count: number) => TranslatedText;
}
