import type { CSSProperties } from 'react';
import { classNames } from '../../primitives/class-names';
import { moneyLineKey } from './MoneySummary.logic';
import type { MoneySummaryProps } from './MoneySummary.types';
import { MoneySummaryRow } from './MoneySummaryRow';
import { MoneySummaryTotal } from './MoneySummaryTotal';

interface WebMoneySummaryProps extends MoneySummaryProps {
  className?: string;
  style?: CSSProperties;
}

/**
 * **What the forty lines add up to.** Cost + battery − incentive −
 * discount = payable, recomputed BY THE SERVER on every change — an ITEMISED EQUATION, not a single stat.
 *
 * **A payable at or below zero is shown, with a warning** (the negative figure, never
 * hidden; the block is Generate's). **A failed reconciliation prints no price** (a
 * disagreement is a defect, not a display difference), and neither does an unresolved line — no
 * figure without a resolved value. The arithmetic is the server's; this block prints it.
 *
 * It survives a page break: `data-keep-together` pairs with `tokens/print.css`.
 *
 * This file composes: one member of the equation is `MoneySummaryRow`, and what they add up to —
 * or the reason they do not add up to a price — is `MoneySummaryTotal`.
 */
export function MoneySummary({
  equation,
  words,
  payableLabel = words.payable,
  overline = words.overline,
  surface = 'screen',
  provenance,
  note,
  density = 'expressive',
  className,
  style,
}: WebMoneySummaryProps) {
  return (
    <section
      data-keep-together=""
      aria-label={overline}
      className={classNames('hg-money-summary', className)}
      data-surface={surface}
      data-density={density}
      style={style}
    >
      <p className="hg-money-summary-overline hg-overline">{overline}</p>
      <div>
        {equation.lines.map((l) => (
          <MoneySummaryRow key={moneyLineKey(l)} line={l} unresolved={words.unresolvedLine} />
        ))}
      </div>

      <MoneySummaryTotal
        money={equation}
        words={words}
        payableLabel={payableLabel}
        provenance={provenance}
        note={note}
      />
    </section>
  );
}
