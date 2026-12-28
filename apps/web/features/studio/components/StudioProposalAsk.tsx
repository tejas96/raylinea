'use client';
import type { DesignTakenWire } from '@raylinea/contracts';
import type { DesignProposalScreen, ProposalAsks } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, ShellGlyph, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { useProposalDoor } from '../hooks/use-proposal-door';

type Said = StudioCanvasWords['proposal'];
type Row = keyof DesignTakenWire;
type Parts = DesignTakenWire['panels'];

/** The models of two lists are the same, and only how many differs. */
const sameBrands = (one: Parts, other: Parts) =>
  one.length === other.length && one.every(({ brand }, at) => brand === other[at]?.brand);

function useValues(said: Said, { before, after }: Pick<ProposalAsks, 'before' | 'after'>) {
  const format = useFormat();
  const size = (value: number | null, unit: string) =>
    value === null ? said.none : format.withUnit(value, unit);
  const money = (amount: string | null) =>
    amount === null ? said.none : format.moneyPlain(amount);
  const parts = (of: 'panels' | 'inverters', side: DesignTakenWire) => {
    const counted = side[of];
    if (counted.length === 0) return said.none;
    const same = sameBrands(before[of], after[of]);
    return counted
      .map(({ brand, count }) =>
        same && count !== null ? format.number(count) : said.part(brand, count),
      )
      .join(', ');
  };
  return (row: Row, side: DesignTakenWire): string => {
    switch (row) {
      case 'capacityKw':
        return size(side.capacityKw, 'kW');
      case 'batteryKwh':
        return size(side.batteryKwh, 'kWh');
      case 'yearlyKwh':
        return size(side.yearlyKwh === null ? null : Math.round(side.yearlyKwh), 'kWh');
      case 'yearlyFallPercent':
        return size(side.yearlyFallPercent ?? null, '%');
      case 'systemType':
        return said.systemType(side.systemType);
      case 'panels':
      case 'inverters':
        return parts(row, side);
      case 'extras':
        return side.extras.length === 0 ? said.none : side.extras.join(', ');
      case 'price':
      case 'batteryPrice':
        return money(side[row]);
    }
  };
}

/** The rows a person may have typed. */
const TYPED: Partial<Readonly<Record<Row, (stays: ProposalAsks['stays']) => boolean>>> = {
  price: (stays) => stays.price,
  batteryPrice: (stays) => stays.batteryPrice,
  yearlyKwh: (stays) => stays.months,
};

function AskRow({ row, asks, said }: { row: Row; asks: ProposalAsks; said: Said }) {
  const { stays, priceWaits } = asks;
  const value = useValues(said, asks);
  const [was, is] = [value(row, asks.before), value(row, asks.after)];
  const typed = TYPED[row]?.(stays) === true;
  // Said once: under the system's price, else under the battery's.
  const waits = row === 'price' || (row === 'batteryPrice' && stays.price) ? priceWaits : null;
  const under = typed ? said.typed : waits === null ? null : said.priceWaits(waits);
  return (
    <div className="hg-ask-row">
      <dt>
        {said.row(row)}
        {under === null ? null : <small>{under}</small>}
      </dt>
      {typed || was === is ? (
        <dd>
          <b>{is}</b>
        </dd>
      ) : (
        <dd>
          <span>{was}</span>
          <ShellGlyph name="arrow-right" size="sm" tone="secondary" />
          <span className="hg-spoken-only">{said.becomes}</span>
          <b>{is}</b>
        </dd>
      )}
    </div>
  );
}

/** Before anything of a proposal gives way to the design: each row that would be another, as it is and as it becomes. */
export function StudioProposalAsk({
  proposal,
  asks,
  words,
  footRef,
}: {
  proposal: Pick<DesignProposalScreen, 'sending' | 'moves' | 'house'>;
  asks: ProposalAsks;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const { sending, moves, house } = proposal;
  const { proposal: said } = words;
  const door = useProposalDoor() ?? (() => undefined);
  const { title, why, take, keep } = said.ask(asks.from, asks.number);
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-ask"
      data-part="proposal"
      aria-label={title}
    >
      <div className="hg-panels-head hg-ask-head">
        <h2>{title}</h2>
        <IconButton label={words.closeCard} variant="ghost" onClick={moves.close}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </div>
      <p className="hg-ask-why">{why}</p>
      <dl className="hg-ask-rows">
        {asks.rows.map((row) => (
          <AskRow key={row} {...{ row, asks, said }} />
        ))}
      </dl>
      {house.on ? (
        <p className="hg-ask-why" role="status">
          {said.picturing}
        </p>
      ) : null}
      <div className="hg-ask-acts">
        <Button variant="ghost" size="md" disabled={sending} onClick={() => moves.keep(door)}>
          {keep}
        </Button>
        <Button variant="primary" size="md" loading={sending} onClick={() => moves.take(door)}>
          {take}
        </Button>
      </div>
    </section>
  );
}
