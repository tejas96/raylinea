'use client';
import { useLogSpans, useMoneyText, useSetSourceCost, useSourceReport } from '@raylinea/data/react';
import { NumberField, SegmentedControl } from '@raylinea/ui';
import { useState } from 'react';
import { FormPanel, useDealNames } from '../../shared';
import { useT } from '../words';

interface CostPanelProps {
  readonly open: boolean;
  readonly onClose: () => void;
}

const MONTHS = ['thisMonth', 'lastMonth'] as const;
type Month = (typeof MONTHS)[number];

/** What each source cost in a month, all in one go: so a lead and a sale have a price. */
export function CostPanel({ open, onClose }: CostPanelProps) {
  const t = useT();
  const names = useDealNames();
  const { typedOf, keptOf } = useMoneyText();
  const spans = useLogSpans();
  const setCost = useSetSourceCost();
  const [month, setMonth] = useState<Month>('thisMonth');
  const [typed, setTyped] = useState<Readonly<Record<string, number | null>>>({});
  const span = spans.find(({ key }) => key === month);
  const report = useSourceReport(
    open && span !== undefined ? { from: span.from, to: span.to } : null,
  );
  const costs = new Map(
    report.kind === 'ready'
      ? report.value.items.map(({ source, costAmount }) => [source, costAmount])
      : [],
  );
  const sources = names.choices.filter(
    ({ list, key, isOff }) => list === 'source' && key !== 'unknown' && (!isOff || costs.has(key)),
  );
  const close = () => {
    setTyped({});
    setCost.clear();
    onClose();
  };
  const send = async () => {
    if (span === undefined) return;
    for (const [source, amount] of Object.entries(typed)) {
      const kept = amount === null ? null : keptOf(amount);
      const answer = await setCost.run({ source, month: span.from, amount: kept });
      if (answer.kind !== 'done') return;
    }
    close();
  };
  const shownOf = (source: string) => {
    if (source in typed) return typed[source] ?? undefined;
    const cost = costs.get(source) ?? null;
    return cost === null ? undefined : typedOf(cost);
  };
  const isDirty = Object.keys(typed).length > 0;
  return (
    <FormPanel
      open={open}
      title={t('figures.writeCosts')}
      why={t('figures.costsWhat')}
      isDirty={isDirty}
      isOut={setCost.pending}
      failure={setCost.failure}
      act={t('figures.saveCosts')}
      onSend={() => void send()}
      onClose={close}
    >
      <SegmentedControl
        className="self-start"
        ariaLabel={t('figures.time')}
        value={month}
        onChange={(next) => {
          // What was typed belongs to the month that was open.
          if (!isDirty) setMonth(next);
        }}
        options={MONTHS.map((each) => ({
          value: each,
          label: t(`logSpan.${each}`),
          disabled: isDirty && each !== month,
        }))}
      />
      {sources.map(({ key }) => (
        <NumberField
          key={`${month}-${key}`}
          label={t('lead.fact', { said: names.source(key) })}
          currency
          min={0}
          steppers={false}
          commits="as-typed"
          value={shownOf(key)}
          onCommit={(amount) => setTyped((now) => ({ ...now, [key]: amount }))}
          onClear={() => setTyped((now) => ({ ...now, [key]: null }))}
        />
      ))}
    </FormPanel>
  );
}
