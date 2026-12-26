'use client';
import type { BomMoney } from '@raylinea/data/react';
import type { BomGroupName, ShownGroup } from '@raylinea/domain';
import { Chip, IconButton, Pressable, ShellGlyph, type ShellGlyphName } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { type BomFacts, BomItem, BomRow, type BomWords } from './StudioBomLine';
import { BomPrice } from './StudioBomMoney';

const GROUP_GLYPH: Readonly<Record<BomGroupName, ShellGlyphName>> = {
  panels: 'sun',
  inverters: 'inverter',
  mms: 'hammer',
  dc: 'cable',
  ac: 'plug-zap',
  protection: 'shield-check',
  civil: 'package',
  monitoring: 'monitor',
  consumables: 'box',
  services: 'wrench',
};

export interface GroupFacts extends BomFacts {
  readonly group: ShownGroup;
  readonly closed: boolean;
  /** `null`: with only the lines changed by hand in sight, no group closes, and none says the sum of all its lines. */
  readonly onToggle: ((group: BomGroupName) => void) | null;
}

/** How many of its lines the sum of a group has not, for they have no rate; before the first rate no sum stands. */
const lacksIn = (money: BomMoney | null, group: BomGroupName): number =>
  money?.sums.kind === 'ready' && !money.none
    ? (money.sums.value.groups.get(group)?.missing ?? 0)
    : 0;

/** The head of a group: a press closes its lines, or opens them again; its + adds an item to it. */
function GroupHead({
  group: { group, lines },
  closed,
  words,
  may,
  acts,
  onToggle,
  money,
  priced,
}: GroupFacts & {
  /** What it costs, on a phone in place of how many it holds. */
  priced?: ReactNode;
}) {
  const items = lines.filter(({ counts }) => counts).length;
  const lacks = onToggle === null ? 0 : lacksIn(money, group);
  const said = (
    <>
      <ShellGlyph name={GROUP_GLYPH[group]} size="md" tone="current" />
      <span className="hg-bom-group-said">
        <b>{words.group(group)}</b>
        {items === 0 ? null : <span>{priced ?? words.items(items)}</span>}
        {lacks === 0 ? null : <span>{words.money.missing(lacks)}</span>}
      </span>
    </>
  );
  return (
    <div className="hg-bom-group-head">
      {onToggle === null ? (
        <div className="hg-bom-group">{said}</div>
      ) : (
        <Pressable
          className="hg-bom-group"
          accessibilityState={{ expanded: !closed }}
          onPress={() => onToggle(group)}
        >
          {said}
          <ShellGlyph name={closed ? 'chevron-right' : 'chevron'} size="md" tone="current" />
        </Pressable>
      )}
      {may ? (
        <IconButton
          className="hg-bom-group-add"
          label={words.change.addTo(words.group(group))}
          variant="ghost"
          onClick={() => {
            // What is added stands in it: a closed group opens.
            if (closed) onToggle?.(group);
            acts.startAdd(group);
          }}
        >
          <ShellGlyph name="plus" size="md" />
        </IconButton>
      ) : null}
    </div>
  );
}

/** What a job may need and no drawing says: one tap adds it. */
function Offers({ group: { offers }, words, say, acts }: GroupFacts) {
  return (
    <div className="hg-bom-offers">
      <span>{words.change.optional}</span>
      {offers.map((option) => (
        <Chip key={option} density="pick" glyph="plus" onClick={() => acts.addOption(option)}>
          {words.option(option, say)}
        </Chip>
      ))}
    </div>
  );
}

/** The tick, the item, its three counts and their unit; then the make and the note, or what it costs. */
const COUNT_COLUMNS = 6;
const PRICE_COLUMNS = 4;
const columnsOf = (money: BomMoney | null): number => {
  if (money === null) return COUNT_COLUMNS + 2;
  return COUNT_COLUMNS + (money.none ? 1 : PRICE_COLUMNS);
};

/** The two sums that end a head of the table, over the amounts and the totals of its lines. */
function SumCells({
  money,
  of,
  words,
}: {
  money: BomMoney;
  of: Parameters<typeof BomPrice>[0]['of'];
  words: BomWords;
}) {
  const price = { money, of, none: words.none };
  return (
    <>
      <td data-of="total">
        <BomPrice {...price} part="amount" />
      </td>
      <td />
      <td data-of="total">
        <BomPrice {...price} part="total" />
      </td>
    </>
  );
}

/** What the balance of system costs, over the first of its groups. */
export function BomBosRow({
  money,
  words,
  phone,
}: {
  money: BomMoney;
  words: BomWords;
  phone: boolean;
}) {
  const { bos, bosWhat } = words.money;
  const sum = money.sums.kind === 'ready' ? money.sums.value.bos : null;
  const of = sum?.cost ?? null;
  const said = (
    <span className="hg-bom-group-said">
      <b>{bos}</b>
      <span>{bosWhat}</span>
      {sum === null || sum.missing === 0 ? null : <span>{words.money.missing(sum.missing)}</span>}
    </span>
  );
  if (phone) {
    return (
      <div className="hg-bom-bos">
        {said}
        {of === null && money.sums.kind !== 'loading' ? null : (
          <b>
            <BomPrice {...{ money, of }} none={words.none} part="amount" />
          </b>
        )}
      </div>
    );
  }
  return (
    <tbody className="hg-bom-bos">
      <tr>
        <th colSpan={COUNT_COLUMNS + 1} scope="rowgroup">
          {said}
        </th>
        <SumCells {...{ money, of, words }} />
      </tr>
    </tbody>
  );
}

/** The sum of a group; `null` before it is known, or with no rate in it. */
const costIn = (money: BomMoney | null, { group }: ShownGroup) =>
  money?.sums.kind === 'ready' ? (money.sums.value.groups.get(group)?.cost ?? null) : null;

/** A group of the BOM as a part of the laptop's table. */
export function BomGroupRows(facts: GroupFacts) {
  const { group, closed, money, words, onToggle } = facts;
  const columns = columnsOf(money);
  const priced =
    money !== null && !money.none && onToggle !== null && group.lines.some(({ counts }) => counts);
  return (
    <tbody>
      <tr data-priced={priced}>
        <th colSpan={priced ? COUNT_COLUMNS + 1 : columns} scope="rowgroup">
          <GroupHead {...facts} />
        </th>
        {priced ? <SumCells {...{ money, words }} of={costIn(money, group)} /> : null}
      </tr>
      {closed ? null : group.lines.map((line) => <BomRow key={line.key} {...facts} line={line} />)}
      {closed || group.offers.length === 0 ? null : (
        <tr data-of="offers">
          <td />
          <td colSpan={columns - 1}>
            <Offers {...facts} />
          </td>
        </tr>
      )}
    </tbody>
  );
}

/** The same group on a phone, a list of blocks. */
export function BomGroupList(facts: GroupFacts) {
  const { group, closed, money, words, onToggle } = facts;
  const cost = costIn(money, group);
  const waits = money !== null && !money.none && money.sums.kind === 'loading';
  const priced =
    money === null || onToggle === null || (cost === null && !waits) ? undefined : (
      <BomPrice {...{ money }} of={cost} none={words.none} part="amount" />
    );
  return (
    <section aria-label={words.group(group.group)}>
      <GroupHead {...facts} priced={priced} />
      {closed || group.lines.length === 0 ? null : (
        <ul className="hg-bom-items">
          {group.lines.map((line) => (
            <BomItem key={line.key} {...facts} line={line} />
          ))}
        </ul>
      )}
      {closed || group.offers.length === 0 ? null : <Offers {...facts} />}
    </section>
  );
}
