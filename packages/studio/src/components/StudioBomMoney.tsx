'use client';
import type { BomActs, BomMoney, BomPricesTrouble, BomShown } from '@raylinea/data/react';
import { PERCENT_DECIMALS, type ShownLine } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Pressable, ShellGlyph, Text, useFormat } from '@raylinea/ui';
import { BomItemsSaid } from './StudioBomEvery';
import { BomBone, BomFigure } from './StudioBomFigure';

type BomWords = StudioCanvasWords['bom'];
type Sum =
  BomMoney['lines'] extends ReadonlyMap<string, infer Line extends { cost: unknown }>
    ? Line['cost']
    : never;

/** An amount of the server's; a grey bar while the counts in sight are priced. */
export function BomPrice({
  money: { sums },
  of,
  part,
  none,
}: {
  money: Pick<BomMoney, 'sums'>;
  of: Sum;
  part: 'amount' | 'total';
  none: string;
}) {
  const { moneyPlain } = useFormat();
  if (sums.kind === 'loading') return <BomBone />;
  return <BomFigure said={of === null ? null : moneyPlain(of[part])} none={none} />;
}

interface RateFacts {
  readonly line: ShownLine;
  /** What it is called, which a screen reader hears with its press. */
  readonly name: string;
  readonly money: BomMoney;
  readonly words: BomWords;
  readonly acts: Pick<BomActs, 'openRate'>;
}

/** What one costs, which opens the line's card on its rate; *Add rate* where it has none and is bought. */
export function BomRateSaid({ line, name, money, words, acts }: RateFacts) {
  const { moneyPlain } = useFormat();
  const own = money.lines.get(line.key);
  if (own !== undefined && own.terms === null && money.sums.kind !== 'failed') return <BomBone />;
  const rate = own?.terms?.rate ?? null;
  const { joined, asPrinted } = words.money;
  if (
    own === undefined ||
    (rate === null && !(line.counts && money.mayType && own.terms !== null))
  ) {
    return <BomFigure said={null} none={words.none} />;
  }
  if (rate === null) {
    return (
      <Pressable
        className="hg-bom-add-rate"
        accessibilityLabel={joined([words.money.addRate, asPrinted(name)])}
        onPress={() => acts.openRate(line.key)}
      >
        {words.money.addRate}
      </Pressable>
    );
  }
  const printed = moneyPlain(rate);
  const said =
    Number(rate) === 0
      ? words.money.free
      : own.per === line.unit
        ? printed
        : words.money.each(printed, own.per);
  if (!money.mayType) return said;
  return (
    <Pressable
      className="hg-bom-rate"
      accessibilityLabel={joined([asPrinted(said), asPrinted(name)])}
      onPress={() => acts.openRate(line.key)}
    >
      {said}
    </Pressable>
  );
}

/** "5 %", the tax of a line, said as it is typed: money is worked out of all of it. */
export function useTaxSaid(): (percent: string | null) => string | null {
  const { withUnit } = useFormat();
  return (percent) =>
    percent === null
      ? null
      : withUnit(Number(percent), '%', { maximumFractionDigits: PERCENT_DECIMALS });
}

/** Why no price is here, and the way to it. */
export function BomPricesSaid({
  trouble: { kind, retry },
  words,
}: {
  trouble: BomPricesTrouble;
  words: StudioCanvasWords;
}) {
  const { offline, failed, tooLarge } = words.bom.money;
  return (
    <div className="hg-bom-sums-foot" role="status">
      <p>{{ offline, failed, too_large: tooLarge }[kind]}</p>
      {retry === null ? null : (
        <Button variant="secondary" size="md" onClick={retry}>
          {words.tryAgain}
        </Button>
      )}
    </div>
  );
}

/** Under the title, how many items there are, which *Show all* says where only some stand; and the press to the first one that waits for a rate, or for a save. */
export function BomMoneyFacts({
  list: { money, items, onlyByHand },
  acts,
  words,
  again,
  count,
}: {
  list: Pick<BomShown, 'money' | 'items' | 'onlyByHand'>;
  acts: Pick<BomActs, 'find'>;
  words: BomWords;
  again: StudioCanvasWords['tryAgain'];
  count: number;
}) {
  const said = words.money;
  return (
    <span className="hg-bom-facts">
      {money === null || onlyByHand ? null : <span>{words.items(count)}</span>}
      {money === null || money.none || money.missing === 0 ? null : (
        <Pressable className="hg-studio-link" onPress={() => acts.find('missing')}>
          {said.missing(money.missing)}
        </Pressable>
      )}
      {money === null || money.unsaved === 0 ? null : (
        <Pressable className="hg-studio-link" onPress={() => acts.find('unsaved')}>
          {said.unsaved(money.unsaved)}
        </Pressable>
      )}
      <BomItemsSaid {...{ items, again }} words={said} />
    </span>
  );
}

/** Not one rate yet: why it is worth the work, and the way to the first. */
export function BomFirstRates({ words, acts }: { words: BomWords; acts: Pick<BomActs, 'find'> }) {
  const { money: said } = words;
  return (
    <div className="hg-result-note" data-tone="info">
      <ShellGlyph name="rupee" size="md" tone="current" />
      <span className="hg-result-note-said">
        <b>{said.once}</b> {said.next}
      </span>
      <Button variant="primary" size="md" onClick={() => acts.find('missing')}>
        {said.addRates}
      </Button>
    </div>
  );
}

/** One figure of the foot, over its name. */
function Sum({ said, name, of }: { said: string | null; name: string; of?: 'changes' | 'first' }) {
  return (
    <div data-of={of}>
      <dd>{said ?? <BomBone />}</dd>
      <dt>{name}</dt>
    </div>
  );
}

/** What the whole list costs to buy; why it is not here, where it is not. */
export function BomMoneyFoot({
  money,
  notes,
  words: canvas,
}: {
  money: BomMoney;
  notes: BomShown['notes'];
  words: StudioCanvasWords;
}) {
  const { moneyPlain } = useFormat();
  const { money: words } = canvas.bom;
  const { sums, tax, none, trouble } = money;
  if (trouble !== null) return <BomPricesSaid {...{ trouble, words: canvas }} />;
  const now = sums.kind === 'ready' ? sums.value : null;
  // As the sum beside it was worked out.
  const missing = now?.all.missing ?? money.missing;
  const cost = now?.all.cost ?? null;
  if (none || (now !== null && cost === null && missing > 0)) {
    return (
      <dl className="hg-bom-sums-foot">
        <Sum said={words.noTotal} name={words.missing(missing)} of="first" />
      </dl>
    );
  }
  const printed = (part: 'amount' | 'tax' | 'total') =>
    now === null ? null : moneyPlain(cost === null ? 0 : cost[part]);
  const lacks = [
    words.subtotal,
    ...notes.flatMap((note) =>
      note.kind === 'not_done' || note.kind === 'failed' ? [words.without(note.step)] : [],
    ),
    ...(missing > 0 ? [words.missing(missing)] : []),
    ...(now !== null && now.taxMissing > 0 ? [words.taxMissing(now.taxMissing, tax.name)] : []),
  ];
  const { less, amount } = now?.changes ?? { less: false, amount: null };
  return (
    <dl className="hg-bom-sums-foot" aria-live="polite" aria-busy={now === null}>
      {now === null ? <Text spokenOnly>{words.asking}</Text> : null}
      <Sum said={printed('amount')} name={words.joined(lacks)} of="first" />
      <Sum said={printed('tax')} name={tax.name} />
      <Sum said={printed('total')} name={words.grand} />
      {amount === null ? null : (
        <Sum said={`${less ? '−' : '+'} ${moneyPlain(amount)}`} name={words.changes} of="changes" />
      )}
    </dl>
  );
}
