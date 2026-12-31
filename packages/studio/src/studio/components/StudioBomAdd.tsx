'use client';
import { type BomItems, type BomTyped, useBomItemCost } from '@raylinea/data/react';
import {
  BOM_MAKE_MAX,
  BOM_NAME_MAX,
  BOM_ORDER_MAX,
  BOM_TEXT_MAX,
  type BomGroupName,
  type ShownBom,
} from '@raylinea/domain';
import { numberFieldWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, Checkbox, Input, NumberField } from '@raylinea/ui';
import { useState } from 'react';
import { useBomCardFocus } from '../hooks/use-bom-card-focus';
import { typedRefused, useDoneKeeps } from '../hooks/use-done-keeps';
import type { OverListFacts } from './StudioBomCard';
import { BomPricesSaid } from './StudioBomMoney';
import { BomCostSaid, BomNames, BomRateField, BomTaxField } from './StudioBomRate';
import { BomToolsAt } from './StudioBomTools';
import { BomGroupField, BomUnitField, OWN_UNITS } from './StudioBomWords';

const alike = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** How many names used before stand under the name. */
const NAMES_OFFERED = 4;

/** What is typed of the money of a new item: nothing, until the company's own does not fit. */
interface Typed {
  readonly rate?: number;
  readonly taxPct?: number;
}

/** What a new item costs, asked while it is typed, for a person who may type a rate. */
function useAddMoney(
  { list: { money } }: Pick<OverListFacts, 'list'>,
  item: Parameters<typeof useBomItemCost>[1],
) {
  const [typed, setTyped] = useState<Typed>({});
  const [ticked, setTicked] = useState<boolean | null>(null);
  const may = money?.mayType === true;
  const named = item.name !== '' && item.unit !== '';
  const known = useBomItemCost(money?.designId ?? '', item, typed, may && named);
  const { saved, beyond } = known;
  // With no rate of the company's own, the first one typed is worth keeping. What the company has needs no tick.
  const keeps = saved.kind === 'none' || beyond ? (ticked ?? saved.kind === 'none') : null;
  const says = Object.keys(typed).length > 0;
  return {
    ...{ typed, known, keeps, setTicked },
    money: may ? money : null,
    say: (more: { readonly [Key in keyof Typed]: number | null }) =>
      setTyped((now) =>
        Object.fromEntries(
          Object.entries({ ...now, ...more }).filter(([, value]) => value !== null),
        ),
      ),
    /** `null`: nothing was typed, so the company's own counts. */
    said: may && says ? { said: typed, keeps: keeps === true, seen: known.seen } : null,
  };
}

/** The names typed before that hold what is typed now; one picked brings its unit and its group. */
function Used({
  list,
  words,
  name,
  unit,
  onPick,
}: Pick<OverListFacts, 'list' | 'words'> & {
  name: string;
  unit: string;
  onPick: (used: BomItems['used'][number]) => void;
}) {
  const typed = name.trim().toLowerCase();
  const used = list.items.used
    .filter((each) => each.name.toLowerCase().includes(typed))
    .slice(0, NAMES_OFFERED)
    .map((each) => ({ ...each, key: `${each.name}|${each.unit}` }));
  if (used.length === 0) return null;
  // One name in two units is two items.
  const twice = (named: string) => used.filter((each) => alike(each.name, named)).length > 1;
  return (
    <BomNames
      names={used.map((each) => ({
        key: each.key,
        said: twice(each.name) ? `${each.name}, ${words.bom.unit(each.unit, 1)}` : each.name,
      }))}
      picked={used.find((each) => alike(each.name, name) && alike(each.unit, unit))?.key ?? ''}
      words={words.bom.money}
      onPick={(picked) => {
        const before = used.find((each) => each.key === picked);
        if (before !== undefined) onPick(before);
      }}
    />
  );
}

/** The rate and the tax of the new item, beside what the company saved for its name. */
function Money({
  of: { money, known, keeps, setTicked, say },
  unit,
  words,
}: Pick<OverListFacts, 'words'> & { of: ReturnType<typeof useAddMoney>; unit: string }) {
  if (money === null) return null;
  const { counts, saved } = known;
  return (
    <div className="hg-bom-two">
      <BomRateField
        per={unit === '' ? 'nos' : unit}
        rate={counts.rate}
        {...{ saved, keeps }}
        words={words.bom.money}
        commits="as-typed"
        onSay={(to) => say({ rate: to })}
        onKeep={setTicked}
      />
      <BomTaxField
        tax={money.tax}
        percent={counts.taxPct}
        words={words.bom.money}
        other={words.bom.change.card.other}
        commits="as-typed"
        onSay={(to) => say({ taxPct: to })}
      />
    </div>
  );
}

/** What it costs in all, or why that is not here. */
function Costs({
  of: { money, known },
  words,
}: Pick<OverListFacts, 'words'> & { of: ReturnType<typeof useAddMoney> }) {
  if (money === null) return null;
  const { cost, asking, trouble, counts } = known;
  if (trouble !== null) return <BomPricesSaid {...{ trouble, words }} />;
  return (
    <BomCostSaid
      {...{ cost }}
      asking={asking && counts.rate !== null}
      tax={money.tax.name}
      words={words.bom.money}
      none={words.bom.none}
    />
  );
}

/** *Add an item*: a thing no step counts. Only its name is asked; the rest has a start value or may stay empty. */
export function StudioBomAdd({
  bom,
  group: from,
  ...facts
}: OverListFacts & { bom: ShownBom; group: BomGroupName }) {
  const t = useTranslate();
  const { words, say, acts, list } = facts;
  const { change } = words.bom;
  const { card, add } = change;
  const ref = useBomCardFocus(from);
  const [name, setName] = useState('');
  /** How often the name was asked for: once as the form opens, and at each *Add* without one. */
  const [asked, setAsked] = useState(1);
  const [order, setOrder] = useState(1);
  const [unit, setUnit] = useState<string>('nos');
  const [unitAsked, setUnitAsked] = useState(0);
  const [group, setGroup] = useState(from);
  const [more, setMore] = useState({ spec: '', make: '', note: '' });
  const [told, setTold] = useState(false);
  const [every, setEvery] = useState(false);
  const item = { name: name.trim(), unit: unit.trim(), order, group };
  const priced = useAddMoney(facts, item);
  const { money: said } = words.bom;
  const there = bom.groups
    .flatMap(({ lines }) => lines)
    .find((line) => name.trim() !== '' && alike(words.bom.name(line, say), name));
  const typedWords: BomTyped = Object.fromEntries(
    Object.entries(more).flatMap(([key, word]) => (word.trim() === '' ? [] : [[key, word.trim()]])),
  );
  const onAdd = () => {
    if (name.trim() === '') setAsked((times) => times + 1);
    else if (unit.trim() === '') setUnitAsked((times) => times + 1);
    else {
      acts.add(
        { ...item, ...typedWords, ...(told && { told }) },
        { priced: priced.said && { ...priced.said, book: said.book }, every },
      );
    }
  };
  // The design counts whole things: half a one goes in as an item of its own.
  const adds =
    there?.unit === unit &&
    (there.from === 'own' || (there.from === 'design' && Number.isInteger(order)));
  // An order past what a list holds is refused with its reason, and *Add* waits for it.
  const done = useDoneKeeps(onAdd);
  const addTo = useDoneKeeps(() => {
    // The number the press kept may be one the design cannot take: the button goes, and nothing is added.
    if (there === undefined || !adds) return;
    // What did not go into the design is priced nowhere, and no new design has it.
    if (!acts.addTo(there.key, order, typedWords, told)) return;
    if (priced.said) {
      // The form shows what is known of an item of a person's own by that name, and nothing of the design's.
      const seen = there.own === null ? null : priced.said.seen;
      acts.sayPriced(there.key, { ...priced.said, seen, book: said.book });
    }
    if (!every || there.own === null) return;
    const { id: _id, ...own } = there.own;
    acts.setEvery(own, true);
  });
  const field = (key: keyof typeof more, maxLength: number) => (
    <Input
      label={card[key]}
      value={more[key]}
      placeholder={change.optional}
      maxLength={maxLength}
      onChange={(word) => setMore((now) => ({ ...now, [key]: word }))}
    />
  );
  return (
    <aside ref={ref} className="hg-bom-card" aria-label={add.title} tabIndex={-1}>
      <div className="hg-panels-head hg-bom-head">
        <h2>{add.title}</h2>
        <BomToolsAt {...facts} said onClose={acts.closeCard} />
        <p className="hg-bom-spec">{add.why}</p>
      </div>
      <div className="hg-bom-fields">
        <Input
          label={card.name}
          value={name}
          maxLength={BOM_NAME_MAX}
          focusRequest={asked}
          {...(asked > 1 && name.trim() === '' ? { error: card.nameNeeded } : {})}
          onChange={setName}
        />
        <Used
          {...{ list, words, name, unit }}
          onPick={(before) => {
            setName(before.name);
            setUnit(before.unit);
            setGroup(before.group);
          }}
        />
        {there === undefined ? null : (
          <div className="hg-bom-there" role="status">
            <span>{add.there}</span>
            {adds ? (
              <Button variant="secondary" size="md" onClick={addTo}>
                {add.addTo}
              </Button>
            ) : null}
          </div>
        )}
        <NumberField
          label={card.order}
          value={order}
          min={0}
          max={BOM_ORDER_MAX}
          step={1}
          precision={2}
          unit={words.bom.unit(unit, order)}
          outOfRange="refuse"
          onRefused={typedRefused}
          words={numberFieldWords(t)}
          onCommit={setOrder}
        />
        <div className="hg-bom-two" data-of="unit">
          <BomUnitField
            units={OWN_UNITS}
            unit={unit}
            words={words.bom}
            closeLabel={words.closeCard}
            onPick={setUnit}
            onType={setUnit}
            asked={unitAsked}
          />
          <BomGroupField
            group={group}
            words={words.bom}
            closeLabel={words.closeCard}
            onPick={setGroup}
          />
        </div>
        <Money {...{ unit: item.unit, words }} of={priced} />
        {field('make', BOM_MAKE_MAX)}
        {field('spec', BOM_TEXT_MAX)}
        {field('note', BOM_TEXT_MAX)}
        {there === undefined || there.own !== null ? (
          <Checkbox label={card.told} checked={told} onChange={setTold} />
        ) : null}
        <Checkbox label={said.card.every} checked={every} onChange={setEvery} />
      </div>
      <Costs of={priced} words={words} />
      <div className="hg-bom-card-foot">
        <Button variant="secondary" onClick={acts.closeCard}>
          {add.cancel}
        </Button>
        <Button variant="primary" fullWidth onClick={done}>
          {add.add}
        </Button>
      </div>
    </aside>
  );
}
