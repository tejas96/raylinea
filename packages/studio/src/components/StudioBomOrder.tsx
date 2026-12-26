'use client';
import { BOM_ORDER_MAX, type BomAct, type ShownLine } from '@raylinea/domain';
import { type BomFigures, numberFieldWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { NumberField, Pressable } from '@raylinea/ui';
import { typedRefused } from '../hooks/use-done-keeps';
import type { BomWords } from './StudioBomLine';

export interface FieldFacts {
  readonly line: ShownLine;
  readonly words: BomWords;
  readonly say: BomFigures;
  readonly act: (act: BomAct) => void;
}

/** A person's own item is counted to two decimals: half a day, 1.5 m³. The design counts whole things. */
const OWN_DECIMALS = 2;

/** The design moved after the order was typed: what it was, what it is, and the two ways on. */
function Moved({ line, words, say, act, was }: FieldFacts & { was: number }) {
  const { card, amount } = words.change;
  // As typed, also where the design fell below what was taken off it.
  const by = line.change?.extra ?? 0;
  const said = (count: number) => amount(count, line.ownUnit, say);
  return (
    <div className="hg-bom-moved">
      <p>{card.moved}</p>
      <dl className="hg-bom-sums">
        <div>
          <dt>
            {card.from}
            <small>{card.was(said(was))}</small>
          </dt>
          <dd>{said(line.base)}</dd>
        </div>
        <div>
          <dt>
            {by < 0 ? card.fewer : card.extra}
            <small>{card.stays}</small>
          </dt>
          <dd>
            {by < 0 ? '−' : '+'} {said(Math.abs(by))}
          </dd>
        </div>
        <div>
          <dt>{card.ordered}</dt>
          <dd>{said(Math.max(0, line.base + by))}</dd>
        </div>
      </dl>
      <p>
        <Pressable className="hg-studio-link" onPress={() => act({ do: 'keep' })}>
          {card.keep(said(Math.max(0, was + by)))}
        </Pressable>
        <Pressable className="hg-studio-link" onPress={() => act({ do: 'use' })}>
          {card.use(said(line.base))}
        </Pressable>
      </p>
    </div>
  );
}

/** The line under the order: what the design needs, what a person made of it, and the way back to it. */
function BesideDesign({ line, words, say, act }: FieldFacts) {
  const { card, amount, label } = words.change;
  const { qty, wastage, base, by, order, holds, line: own } = line;
  if (own === null) return null;
  const said = (count: number) => amount(count, own.unit, say);
  // What whole rolls hold beyond what is asked for.
  const over = order * (holds ?? 1) - (base + by);
  const packed =
    holds === null
      ? null
      : card.held(amount(order, line.unit, say), said(order * holds), over > 0 ? said(over) : null);
  if (by === 0) {
    const cut = own.spec?.kind === 'bar';
    return (
      <p>
        {wastage ? card.sum(said(qty), say.number(wastage)) : card.design(said(base))}
        {cut ? <>. {card.cutList}</> : null}
        {packed === null ? null : <>. {packed}</>}
      </p>
    );
  }
  const kind = by > 0 ? 'extra' : 'fewer';
  return (
    <p>
      {card.design(said(base))} <b>{label({ kind, by: Math.abs(by), unit: own.unit }, say).said}</b>
      {packed === null ? null : <>. {packed}</>}{' '}
      <Pressable className="hg-studio-link" onPress={() => act({ do: 'use' })}>
        {card.use(said(base))}
      </Pressable>
    </p>
  );
}

/** How many are bought: − and + and the figure itself start from the order that is shown. */
export function BomOrderField(facts: FieldFacts) {
  const t = useTranslate();
  const { line, words, act } = facts;
  const moved = line.labels.find((label) => label.kind === 'moved');
  return (
    <div className="hg-bom-field" data-of="order">
      <NumberField
        label={words.change.card.order}
        value={line.order}
        min={0}
        max={BOM_ORDER_MAX}
        step={1}
        precision={line.own === null ? 0 : OWN_DECIMALS}
        unit={words.unit(line.unit, line.order)}
        outOfRange="refuse"
        onRefused={typedRefused}
        words={numberFieldWords(t)}
        onCommit={(to) => act({ do: 'order', to })}
      />
      {moved === undefined ? <BesideDesign {...facts} /> : <Moved {...facts} was={moved.was} />}
    </div>
  );
}
