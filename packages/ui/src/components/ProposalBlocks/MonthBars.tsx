import type { CSSProperties } from 'react';
import { useFormat } from '../MarketProvider/market-context';
import { monthBars, riseOrder } from './ProposalBlocks.logic';

/** A bar's own height and place in the stagger ride into the stylesheet as custom properties. */
type BarVars = CSSProperties & Record<`--${string}`, string | number>;

/**
 * The twelve months as bars, the best one marked. A screen reader hears `label` alone, never a figure that stands on
 * a bar.
 */
export function MonthBars({
  monthly,
  peak,
  figureOf,
  narrow,
  label,
}: {
  monthly: readonly number[];
  /** The best month (`bestMonth`). */
  peak: number;
  /** What stands on a bar; `null`: nothing. */
  figureOf: (month: number) => string | null;
  /**
   * Twelve columns hold a whole short name on paper and where the block has the room; a phone's take the month's
   * letter. The stylesheet picks one by the block's own width.
   */
  narrow: boolean;
  label: string;
}) {
  const format = useFormat();
  const short = format.monthNames('short');
  const letters = format.monthNames('narrow');
  return (
    <div className="hg-pb-bars" role="img" aria-label={label}>
      {monthBars(monthly, peak).map((bar, index) => {
        const vars: BarVars = { '--hg-pb-bar': `${bar.height}%`, '--i': riseOrder(index) };
        const figure = figureOf(index);
        return (
          // biome-ignore lint/suspicious/noArrayIndexKey: twelve months in calendar order
          <div className="hg-pb-bar" key={index} data-peak={bar.peak ? '' : undefined}>
            <div className="hg-pb-bar-col" style={vars}>
              {figure === null ? null : <span className="hg-pb-bar-value">{figure}</span>}
              <i className="hg-pb-bar-fill" />
            </div>
            <span className="hg-pb-bar-name">
              <span data-form="short">{short[index]}</span>
              {narrow ? <span data-form="narrow">{letters[index]}</span> : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}
