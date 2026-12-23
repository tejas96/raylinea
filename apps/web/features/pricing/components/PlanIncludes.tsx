import { PLAN_INCLUDES, PRICING, STUDIO_INCLUDES } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { FactRow, FactRows } from '@raylinea/ui';
import { OpenRow } from './OpenRow';

interface PlanIncludesProps {
  open: boolean;
  onToggle: () => void;
}

/** What every plan includes: one list, opened in place — never a grid of ticks. */
export function PlanIncludes({ open, onToggle }: PlanIncludesProps) {
  const t = useTranslate();
  return (
    <div className="hg-pricing-includes">
      <OpenRow icon="grid" title={t(PRICING.includes)} open={open} onToggle={onToggle} />
      {open ? (
        <FactRows density="expressive" form="lead">
          <FactRow label={t(PRICING.everyPlan)} values={PLAN_INCLUDES.map((item) => t(item))} />
          <FactRow label={t(PRICING.studio)} values={STUDIO_INCLUDES.map((item) => t(item))} />
        </FactRows>
      ) : null}
    </div>
  );
}
