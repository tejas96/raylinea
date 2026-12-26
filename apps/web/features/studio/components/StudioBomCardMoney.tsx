'use client';
import { type BomActs, type BomLineMoney, type BomMoney, underRate } from '@raylinea/data/react';
import type { ShownLine } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { useTaxSaid } from './StudioBomMoney';
import { BomRateField, BomRateTroubleSaid, BomSupplierField, BomTaxField } from './StudioBomRate';

/** What the fields of a card's money read: the line, what is known of it, and the other cable where they are one. */
export interface CardMoneyFacts {
  readonly line: ShownLine;
  readonly own: BomLineMoney;
  readonly money: BomMoney;
  readonly twin: string | undefined;
  /** The card was opened for its rate. */
  readonly forRate: boolean;
  readonly words: StudioCanvasWords;
  readonly acts: BomActs;
}

/** Why the last change of a field is not saved, under that field; one that names none stands under the rate. */
function Trouble({
  line: { key },
  own: { trouble },
  words,
  acts,
  under,
}: CardMoneyFacts & { under: 'rate' | 'taxPct' | 'supplier' }) {
  if (trouble === null) return null;
  return (trouble.kind === 'changed' ? trouble.field : 'rate') === under ? (
    <BomRateTroubleSaid
      {...{ trouble, words: words.bom.money }}
      again={words.tryAgain}
      onTheirs={() => acts.takeTheirs(key)}
      onAgain={() => acts.sendAgain(key)}
    />
  ) : null;
}

/** What the company saved is not read yet: anything typed now would be typed over nothing. */
const waitsFor = ({ own, money }: Pick<CardMoneyFacts, 'own' | 'money'>): boolean =>
  own.terms === null && money.trouble === null;

/** The rate of a line, and whether all designs have it too. */
export function CardRate(facts: CardMoneyFacts) {
  const { line, own, twin, forRate, words, acts } = facts;
  const { money: said } = words.bom;
  const { trouble } = own;
  const here = underRate(trouble);
  // Why it is not saved takes the place of what the company has; its tick stays where that is the way out.
  const ticks = !here || trouble?.kind === 'noRoom';
  return (
    <BomRateField
      per={own.per}
      rate={own.typed.rate}
      saved={here ? { kind: 'none' } : own.saved}
      keeps={ticks ? own.keeps : null}
      words={said}
      focused={forRate}
      waits={waitsFor(facts)}
      trouble={<Trouble {...facts} under="rate" />}
      onSay={(rate) => acts.say(line.key, { rate }, said.book, twin)}
      onKeep={(on) => acts.keepRate(line.key, on, said.book, twin)}
    />
  );
}

export function CardTax(facts: CardMoneyFacts) {
  const { line, own, money, twin, words, acts } = facts;
  const { money: said, change } = words.bom;
  return (
    <div className="hg-bom-field">
      <BomTaxField
        tax={money.tax}
        percent={own.typed.taxPct}
        words={said}
        other={change.card.other}
        waits={waitsFor(facts)}
        onSay={(taxPct) => acts.say(line.key, { taxPct }, said.book, twin)}
      />
      <Trouble {...facts} under="taxPct" />
    </div>
  );
}

export function CardSupplier(facts: CardMoneyFacts) {
  const { line, own, money, twin, words, acts } = facts;
  const { money: said, change } = words.bom;
  return (
    <div className="hg-bom-field">
      <BomSupplierField
        supplier={own.typed.supplier}
        suppliers={money.suppliers}
        words={said}
        optional={change.optional}
        waits={waitsFor(facts)}
        onSay={(supplier) => acts.say(line.key, { supplier }, said.book, twin)}
      />
      <Trouble {...facts} under="supplier" />
    </div>
  );
}

/** The same three for a person who only looks. */
export function useCardMoneySaid({
  own,
  money,
  words,
}: Pick<CardMoneyFacts, 'own' | 'money' | 'words'>): readonly (readonly [string, string])[] {
  const { moneyPlain } = useFormat();
  const taxSaid = useTaxSaid();
  const { money: said } = words.bom;
  const { rate = null, taxPct = null, supplier = null } = own.terms ?? {};
  const all = [
    [said.card.per(own.per), rate === null ? null : moneyPlain(rate)],
    [money.tax.name, taxSaid(taxPct)],
    [said.card.supplier, supplier],
  ] as const;
  return all.flatMap(([name, value]) => (value === null ? [] : [[name, value] as const]));
}
