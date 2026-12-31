'use client';
import type { BomLineMoney, BomMoney, BomRateTrouble, BomSavedRate } from '@raylinea/data/react';
import {
  type BoughtTerms,
  PERCENT_DECIMALS,
  PRICE_WHOLE_DIGITS_MAX,
  SUPPLIER_NAME_MAX,
} from '@raylinea/domain';
import { numberFieldWords, type StudioCanvasWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import {
  Checkbox,
  Chip,
  Input,
  NumberField,
  type NumberFieldCommits,
  Pressable,
  SegmentedControl,
  useFormat,
} from '@raylinea/ui';
import { useState } from 'react';
import { typedRefused } from '../hooks/use-done-keeps';
import { BomBone, BomFigure } from './StudioBomFigure';
import { useTaxSaid } from './StudioBomMoney';

type MoneyWords = StudioCanvasWords['bom']['money'];

const PERCENT_MAX = 100;
const OTHER = 'other';
/** How many names used before stand beside an empty field. */
const NAMES_OFFERED = 3;

/** Why the last change is not saved, and the ways on. Nobody's figure is lost: the one typed stands in its field. */
export function BomRateTroubleSaid({
  trouble,
  words,
  again,
  onTheirs,
  onAgain,
}: {
  trouble: BomRateTrouble;
  words: MoneyWords;
  again: StudioCanvasWords['tryAgain'];
  onTheirs: () => void;
  onAgain: () => void;
}) {
  const { card } = words;
  const { moneyPlain } = useFormat();
  const taxSaid = useTaxSaid();
  if (trouble.kind === 'refused' || trouble.kind === 'noRoom') {
    return <p role="alert">{card[trouble.kind]}</p>;
  }
  if (trouble.kind !== 'changed') {
    return (
      <p role="alert">
        {card[trouble.kind]}{' '}
        <Pressable className="hg-studio-link" onPress={onAgain}>
          {again}
        </Pressable>
      </p>
    );
  }
  const { field, by, to } = trouble;
  const said = { rate: to && moneyPlain(to), taxPct: taxSaid(to), supplier: to }[field];
  return (
    <p role="alert">
      {card.changed(by, said)}{' '}
      <Pressable className="hg-studio-link" onPress={onTheirs}>
        {card.useIt}
      </Pressable>{' '}
      <Pressable className="hg-studio-link" onPress={onAgain}>
        {card.keepMine}
      </Pressable>
    </p>
  );
}

/** What the company saved, beside the rate of this design; and the tick that saves what is typed here for all. */
function Beside({
  saved,
  keeps,
  words,
  onSaved,
  onKeep,
}: {
  saved: BomSavedRate;
  keeps: boolean | null;
  words: MoneyWords;
  onSaved: () => void;
  onKeep: (on: boolean) => void;
}) {
  const { moneyPlain } = useFormat();
  const { card } = words;
  return (
    <>
      {saved.kind === 'same' ? <p>{card.yours}</p> : null}
      {saved.kind !== 'other' ? null : (
        <p>
          {card.saved(moneyPlain(saved.rate))}{' '}
          <Pressable className="hg-studio-link" onPress={onSaved}>
            {card.useIt}
          </Pressable>
        </p>
      )}
      {keeps === null ? null : <Checkbox label={card.keep} checked={keeps} onChange={onKeep} />}
    </>
  );
}

/** What the price columns hold: the field refuses more, in place of the server. */
const RATE_MAX = 10 ** PRICE_WHOLE_DIGITS_MAX - 1;

/** What one costs, in the company's money. It saves as it is left; emptied, the company's own counts again. */
export function BomRateField({
  per,
  rate,
  words,
  commits = 'on-leave',
  focused = false,
  trouble = null,
  waits = false,
  onSay,
  ...beside
}: {
  per: string;
  rate: string | null;
  words: MoneyWords;
  commits?: NumberFieldCommits;
  /** The card was opened for it. */
  focused?: boolean;
  /** Why the last change is not saved. */
  trouble?: React.ReactNode;
  /** What the company saved is not read yet: a rate typed now would be typed over nothing. */
  waits?: boolean;
  saved: BomSavedRate;
  keeps: boolean | null;
  onSay: (rate: number | null) => void;
  onKeep: (on: boolean) => void;
}) {
  const t = useTranslate();
  const { pack } = useFormat();
  return (
    <div className="hg-bom-field" data-of="rate">
      <NumberField
        label={words.card.per(per)}
        {...(rate === null ? {} : { value: Number(rate) })}
        {...(focused ? { focusRequest: 1 } : {})}
        currency
        min={0}
        max={RATE_MAX}
        precision={pack.minorUnitDigits}
        outOfRange="refuse"
        onRefused={typedRefused}
        disabled={waits}
        words={numberFieldWords(t)}
        commits={commits}
        onCommit={onSay}
        onClear={() => onSay(null)}
      />
      {waits ? (
        <p>
          <BomBone />
        </p>
      ) : (
        <>
          {trouble}
          <Beside {...{ words, ...beside }} onSaved={() => onSay(null)} />
        </>
      )}
    </div>
  );
}

/** The tax: the market's own rates, or another a person types. */
export function BomTaxField({
  tax: { name, rates },
  percent,
  words,
  other,
  commits = 'on-leave',
  waits = false,
  onSay,
}: {
  tax: BomMoney['tax'];
  percent: string | null;
  words: MoneyWords;
  other: StudioCanvasWords['bom']['change']['card']['other'];
  commits?: NumberFieldCommits;
  /** As for the rate. */
  waits?: boolean;
  onSay: (percent: number) => void;
}) {
  const t = useTranslate();
  const taxSaid = useTaxSaid();
  const [typing, setTyping] = useState(false);
  const own = typing || (percent !== null && !rates.includes(percent));
  return (
    <div className="hg-bom-field" data-of="tax">
      <SegmentedControl
        label={words.asPrinted(name)}
        fill
        value={own ? OTHER : (percent ?? '')}
        options={[
          ...rates.map((rate) => ({ value: rate, label: words.asPrinted(taxSaid(rate) ?? '') })),
          { value: OTHER, label: other },
        ].map((option) => ({ ...option, disabled: waits }))}
        onChange={(picked) => {
          setTyping(picked === OTHER);
          if (picked !== OTHER) onSay(Number(picked));
        }}
      />
      {own ? (
        <NumberField
          label={words.card.otherTax(name)}
          {...(percent === null ? {} : { value: Number(percent) })}
          min={0}
          max={PERCENT_MAX}
          precision={PERCENT_DECIMALS}
          disabled={waits}
          outOfRange="refuse"
          onRefused={typedRefused}
          steppers={false}
          unit="%"
          commits={commits}
          words={numberFieldWords(t)}
          onCommit={onSay}
        />
      ) : null}
    </div>
  );
}

/** Whom it is bought from; the names typed before are one tap away while it is empty. */
export function BomSupplierField({
  supplier,
  suppliers,
  words,
  optional,
  waits,
  onSay,
}: {
  supplier: BoughtTerms['supplier'];
  suppliers: readonly string[];
  words: MoneyWords;
  optional: string;
  /** As for the rate. */
  waits: boolean;
  onSay: (supplier: string | null) => void;
}) {
  return (
    <div className="hg-bom-field" data-of="supplier">
      <Input
        label={words.card.supplier}
        value={supplier ?? ''}
        placeholder={optional}
        maxLength={SUPPLIER_NAME_MAX}
        disabled={waits}
        commitOnBlur
        onCommit={onSay}
        onClear={() => onSay(null)}
      />
      {supplier !== null || waits || suppliers.length === 0 ? null : (
        <BomNames
          names={suppliers.slice(0, NAMES_OFFERED).map((name) => ({ key: name, said: name }))}
          words={words}
          onPick={onSay}
        />
      )}
    </div>
  );
}

/** Names typed before, each one tap. */
export function BomNames({
  names,
  picked,
  words,
  onPick,
}: {
  names: readonly { readonly key: string; readonly said: string }[];
  /** The key of the one that stands in the field. */
  picked?: string;
  words: MoneyWords;
  onPick: (key: string) => void;
}) {
  return (
    <fieldset className="hg-bom-names" aria-label={words.card.usedNames}>
      {names.map(({ key, said }) => (
        <Chip
          key={key}
          density="pick"
          {...(picked === undefined ? {} : { active: picked === key })}
          onClick={() => onPick(key)}
        >
          {said}
        </Chip>
      ))}
    </fieldset>
  );
}

/** What it costs in all: over the way out of a card or a form. */
export function BomCostSaid({
  cost,
  asking,
  tax,
  words,
  none,
}: {
  cost: BomLineMoney['cost'];
  asking: boolean;
  tax: string;
  words: MoneyWords;
  none: string;
}) {
  const { moneyPlain } = useFormat();
  if (cost === null && !asking) return null;
  const figure = (part: 'amount' | 'tax' | 'total') => {
    if (cost === null) return <BomBone />;
    const said = cost[part];
    // A tax nobody knows is no ₹0.
    return <BomFigure said={said === null ? null : moneyPlain(said)} none={none} />;
  };
  return (
    <dl className="hg-bom-cost" aria-live="polite" aria-busy={asking}>
      <div>
        <dt>{words.amount}</dt>
        <dd>{figure('amount')}</dd>
      </div>
      <div>
        <dt>{tax}</dt>
        <dd>{figure('tax')}</dd>
      </div>
      <div data-of="total">
        <dt>{words.total}</dt>
        <dd>{figure('total')}</dd>
      </div>
    </dl>
  );
}
