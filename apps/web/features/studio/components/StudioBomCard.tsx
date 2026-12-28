'use client';
import type { BomActs, BomCard, BomLineMoney, BomShown, ResultScreen } from '@raylinea/data/react';
import { BOM_BAR_KG_MAX, BOM_ORDER_MAX, type BomAct } from '@raylinea/domain';
import { type BomFigures, numberFieldWords, type StudioCanvasWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, Checkbox, NumberField } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { useBomCardFocus } from '../hooks/use-bom-card-focus';
import { typedRefused, useDoneKeeps } from '../hooks/use-done-keeps';
import {
  type CardMoneyFacts,
  CardRate,
  CardSupplier,
  CardTax,
  useCardMoneySaid,
} from './StudioBomCardMoney';
import { BomInEvery } from './StudioBomEvery';
import { BomPricesSaid } from './StudioBomMoney';
import { BomOrderField, type FieldFacts } from './StudioBomOrder';
import { BomCostSaid } from './StudioBomRate';
import { BomSizeFields } from './StudioBomSizes';
import { BomToolsAt } from './StudioBomTools';
import {
  BomGroupField,
  BomNameField,
  BomPackField,
  BomUnitField,
  BomWordField,
  OWN_UNITS,
} from './StudioBomWords';
import type { FootUndo } from './StudioFootUndo';

/** What stands over the list of the BOM's window: a line's card, or an item to add. */
export interface OverListFacts {
  readonly list: BomShown;
  readonly words: StudioCanvasWords;
  readonly say: BomFigures;
  readonly moves: Pick<ResultScreen['moves'], 'toStep'>;
  readonly acts: BomActs;
  readonly tools: FootUndo | null;
}

/** The tick over the fields it covers: the other colour of this cable is bought the same way. */
function Together({
  twin,
  words,
  onChange,
}: Pick<FieldFacts, 'words'> & {
  twin: NonNullable<BomCard['twin']>;
  onChange: (on: boolean) => void;
}) {
  const { card } = words.change;
  const { name } = twin.line;
  const black = name !== null && 'part' in name && name.part.endsWith('black');
  return (
    <Checkbox
      label={black ? card.sameBlack : card.sameRed}
      checked={twin.together}
      onChange={onChange}
    />
  );
}

/** What is cut away of a line; of a bar, whose cutting list holds that, the weight of one. */
function Spare({ card, line, words, act }: FieldFacts & { card: BomCard }) {
  const t = useTranslate();
  const { card: said } = words.change;
  const unit = line.line?.unit;
  if (line.wastage === null || unit === undefined) return null;
  if (card.sizes?.of === 'bar') {
    return (
      <NumberField
        label={said.kgEach}
        value={card.sizes.kgEach}
        min={0.01}
        outOfRange="refuse"
        onRefused={typedRefused}
        max={BOM_BAR_KG_MAX}
        precision={2}
        steppers={false}
        unit="kg"
        words={numberFieldWords(t)}
        onCommit={(to) => act({ do: 'kg', to })}
      />
    );
  }
  return (
    <NumberField
      label={said.wastage}
      value={line.wastage}
      min={0}
      max={BOM_ORDER_MAX}
      precision={0}
      steppers={false}
      outOfRange="refuse"
      onRefused={typedRefused}
      unit={words.unit(unit, line.wastage)}
      words={numberFieldWords(t)}
      onCommit={(to) => act({ do: 'wastage', to })}
    />
  );
}

/** Facts of a line, each under its name. */
const Said = ({ all }: { all: readonly (readonly [string, ReactNode])[] }) =>
  all.length === 0 ? null : (
    <dl className="hg-bom-sums">
      {all.map(([name, value]) => (
        <div key={name}>
          <dt>{name}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );

/** What a line costs, for a person who sees it and types none. */
const MoneySaid = (facts: Pick<CardMoneyFacts, 'own' | 'money' | 'words'>) => (
  <Said all={useCardMoneySaid(facts)} />
);

type FieldsFacts = Omit<OverListFacts, 'tools'> &
  Pick<FieldFacts, 'act'> & {
    card: BomCard;
    /** `null`: no right to money, or a line the design no longer has. */
    priced: CardMoneyFacts | null;
  };

/** The card of a person who changes nothing of the design: its facts as words, and the rate, which some may type. */
function Looks({ card: { line, twin }, words: canvas, say, acts, priced }: FieldsFacts) {
  const { bom } = canvas;
  const { card } = bom.change;
  const types = priced?.money.mayType === true;
  const all: readonly (readonly [string, string | null | undefined])[] = [
    [card.order, `${say.number(line.order)} ${bom.unitOf(line, say)}`],
    [card.make, line.make],
    [card.group, bom.group(line.group)],
    [card.note, line.words.note],
  ];
  return (
    <>
      <Said all={all.filter(([, value]) => value)} />
      {twin === null || !types ? null : (
        <Together {...{ twin, words: bom }} onChange={acts.together} />
      )}
      {priced === null ? null : types ? (
        <>
          <CardRate {...priced} />
          <div className="hg-bom-two">
            <CardTax {...priced} />
            <CardSupplier {...priced} />
          </div>
        </>
      ) : (
        <MoneySaid {...priced} />
      )}
    </>
  );
}

/** The fields of a line that the list still has. */
function Fields(facts: FieldsFacts) {
  const { card, list, words: canvas, say, moves, acts, act, priced } = facts;
  const { line, twin } = card;
  const { bom: words, closeCard: closeLabel } = canvas;
  const field = { line, words, say, act };
  if (line.from === 'gone') {
    const { goneWhy, ordered } = words.change.card;
    return (
      <>
        <p>{goneWhy}</p>
        <dl className="hg-bom-sums">
          <div>
            <dt>{ordered}</dt>
            <dd>
              {say.number(line.order)} {words.unitOf(line, say)}
            </dd>
          </div>
        </dl>
      </>
    );
  }
  if (!list.may) return <Looks {...facts} />;
  const types = priced?.money.mayType === true ? priced : null;
  return (
    <>
      {twin === null ? null : <Together {...{ twin, words }} onChange={acts.together} />}
      <BomOrderField {...field} />
      <BomSizeFields
        {...field}
        {...{ card, canvas }}
        counting={list.counting}
        onOwn={acts.ownSection}
        onDraw={acts.draw}
        toStep={moves.toStep}
      />
      {types === null ? null : <CardRate {...types} />}
      {types === null && priced !== null ? <MoneySaid {...priced} /> : null}
      <div className="hg-bom-two">
        <Spare {...field} card={card} />
        {types === null ? null : <CardTax {...types} />}
        <BomWordField {...field} of="make" />
        {types === null ? null : <CardSupplier {...types} />}
      </div>
      <div className="hg-bom-two" data-of="unit">
        {line.own === null ? (
          <BomPackField {...field} closeLabel={closeLabel} />
        ) : (
          <BomUnitField
            units={OWN_UNITS}
            unit={line.unit}
            {...{ words, closeLabel }}
            onPick={(to) => act({ do: 'own_unit', to })}
          />
        )}
        <BomGroupField
          group={line.group}
          {...{ words, closeLabel }}
          onPick={(to) => act({ do: 'group', to })}
        />
      </div>
      <BomNameField {...field} toStep={moves.toStep} />
      <BomWordField {...field} of="spec" />
      <BomWordField {...field} of="note" />
      {line.own === null ? null : (
        <Checkbox
          label={words.change.card.told}
          checked={line.own.told === true}
          onChange={(to) => act({ do: 'told', to })}
        />
      )}
      <BomInEvery {...{ line, list, acts }} words={canvas} />
    </>
  );
}

/** The lines that wait for a rate, without this one. */
const othersMissing = ({ line, own, money }: CardMoneyFacts): number =>
  money.missing - (line.counts && own.terms?.rate === null ? 1 : 0);

/**
 * The ways out: *Remove* leaves a line of the design in the list with its tick off, and *Put it back* ticks it.
 * Opened from the count of missing rates, the next one is one press away.
 */
function Foot({
  card: { line, rate },
  list: { counting, may },
  words,
  acts,
  act,
  priced,
}: Pick<OverListFacts, 'acts' | 'words' | 'list'> &
  Pick<FieldFacts, 'act'> &
  Pick<FieldsFacts, 'card' | 'priced'>) {
  const { card: said } = words.bom.change;
  const done = useDoneKeeps(acts.doneCard);
  // Not as *Done*: with an eye on the rate alone nobody said yes to a count that moved.
  const next = useDoneKeeps(() => {
    acts.closeCard();
    acts.nextRate(line.key);
  });
  const more = rate === 'walk' && priced?.money.mayType === true && othersMissing(priced) > 0;
  const ways = (
    <>
      <Button variant={more ? 'secondary' : 'primary'} fullWidth={!more} onClick={done}>
        {said.done}
      </Button>
      {more ? (
        <Button variant="primary" fullWidth onClick={next}>
          {words.bom.money.card.nextRate}
        </Button>
      ) : null}
    </>
  );
  if (line.from === 'gone' && may) {
    return (
      <>
        <Button variant="secondary" onClick={() => act({ do: 'remove' })}>
          {said.remove}
        </Button>
        <Button variant="primary" fullWidth onClick={() => act({ do: 'keep' })}>
          {said.keepIt}
        </Button>
      </>
    );
  }
  if (!may) return ways;
  const off = line.words.off === true;
  return (
    <>
      <Button
        variant="secondary"
        disabled={counting}
        onClick={() => {
          act(off ? { do: 'off', to: false } : { do: 'remove' });
          if (!off) acts.closeCard();
        }}
      >
        {off ? said.putBack : said.remove}
      </Button>
      {ways}
    </>
  );
}

/** A line of the BOM opened: all of it that a person may change, each field saved as it is left. */
export function StudioBomCard({
  card,
  list,
  words,
  say,
  moves,
  acts,
  tools,
}: OverListFacts & { card: BomCard }) {
  const { line, twin } = card;
  const { bom } = words;
  const ref = useBomCardFocus(line.key);
  const spec = bom.spec(line, say);
  const name = bom.name(line, say);
  // Said with the act: a field that saves as its card goes comes when no card stands open any more.
  const both = twin?.together ? twin.line.key : undefined;
  const act = (to: BomAct) => acts.act(to, line.key, both);
  const { money } = list;
  const own: BomLineMoney | undefined = money?.lines.get(line.key);
  const priced: CardMoneyFacts | null =
    money === null || own === undefined
      ? null
      : { line, own, money, twin: both, forRate: card.rate !== null, words, acts };
  return (
    <aside
      ref={ref}
      className="hg-bom-card"
      aria-label={name}
      tabIndex={-1}
      onFocus={() => acts.enterField(line.key, both)}
      onBlur={acts.leaveField}
    >
      <div className="hg-panels-head hg-bom-head">
        <h2>{name}</h2>
        <BomToolsAt {...{ list, words, say, tools }} said onClose={acts.closeCard} />
        {spec === null ? null : <p className="hg-bom-spec">{spec}</p>}
      </div>
      <div className="hg-bom-fields" inert={list.counting}>
        <Fields {...{ card, list, words, say, moves, acts, act, priced }} />
      </div>
      {money === null || money.trouble === null || priced === null ? null : (
        <BomPricesSaid {...{ trouble: money.trouble, words }} />
      )}
      {priced === null ||
      !line.counts ||
      priced.own.terms?.rate == null ||
      money?.trouble ? null : (
        <BomCostSaid
          cost={priced.own.cost}
          asking={priced.money.sums.kind === 'loading'}
          tax={priced.money.tax.name}
          words={bom.money}
          none={bom.none}
        />
      )}
      <div className="hg-bom-card-foot">
        <Foot {...{ card, list, words, acts, act, priced }} />
      </div>
    </aside>
  );
}
