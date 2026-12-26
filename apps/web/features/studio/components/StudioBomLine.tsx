'use client';
import type { BomActs, BomMoney } from '@raylinea/data/react';
import type { ShownLine } from '@raylinea/domain';
import type { BomFigures, StudioCanvasWords } from '@raylinea/i18n';
import { Badge, Checkbox, Pressable } from '@raylinea/ui';
import type { MouseEvent, ReactNode } from 'react';
import { BomFigure } from './StudioBomFigure';
import { BomPrice, BomRateSaid, useTaxSaid } from './StudioBomMoney';

export type BomWords = StudioCanvasWords['bom'];

/** What every line and every group of the window reads. */
export interface BomFacts {
  readonly words: BomWords;
  readonly say: BomFigures;
  /** The person may change it: a tick, and an item to add. */
  readonly may: boolean;
  /** A card stands behind each line. */
  readonly opens: boolean;
  /** `null`: the person has no right to money, and nothing in the window speaks of it. */
  readonly money: BomMoney | null;
  readonly acts: Pick<BomActs, 'act' | 'openLine' | 'openRate' | 'startAdd' | 'addOption'>;
}

interface LineFacts extends BomFacts {
  readonly line: ShownLine;
}

/** What it is called, how it is not as the design has it, and the facts that a buyer compares. */
function Named({ line, words, say, money }: LineFacts) {
  const spec = words.spec(line, say);
  const taxSaid = useTaxSaid();
  const own = money?.lines.get(line.key);
  const taxed = own?.askTax === true && line.counts ? taxSaid(own.terms?.taxPct ?? null) : null;
  return (
    <>
      <span className="hg-bom-titled">
        <span className="hg-bom-name">{words.name(line, say)}</span>
        {line.labels.map((label) => {
          const { said, tone } = words.change.label(label, say);
          return (
            <Badge key={label.kind} tone={tone} density="functional">
              {said}
            </Badge>
          );
        })}
        {taxed === null || money === null ? null : (
          <Badge tone="warning" density="functional">
            {words.money.card.askTax(words.money.taxOf(money.tax.name, taxed))}
          </Badge>
        )}
      </span>
      {spec === null ? null : <small>{spec}</small>}
    </>
  );
}

/** The name, which opens the line's card where it has one. */
function Opener({ children, ...facts }: LineFacts & { children?: ReactNode }) {
  const { line, opens, acts } = facts;
  const said = (
    <>
      <Named {...facts} />
      {children}
    </>
  );
  if (!opens) return said;
  return (
    <Pressable className="hg-bom-open" onPress={() => acts.openLine(line.key)}>
      {said}
    </Pressable>
  );
}

/** Its tick: off, it stays in the list and is not bought. A line the design dropped has a question, no tick. */
function Tick({ line, words, say, may, acts }: LineFacts) {
  if (!may || line.from === 'gone') return null;
  return (
    <Checkbox
      ariaLabel={words.change.include(words.called(line, say))}
      checked={!line.words.off}
      onChange={(on) => acts.act({ do: 'off', to: !on }, line.key)}
    />
  );
}

/** The make and the note, under the name: on a laptop only where the money takes their columns, on a phone always. */
const besideOf = ({ words: { make, note } }: ShownLine): string =>
  [make, note].filter((word) => word !== undefined).join(', ');

/** What it costs, as the last columns of its row; with not one rate in the list, the rate alone. */
function MoneyCells({ line, money, words, say, acts }: LineFacts & { money: BomMoney }) {
  const taxSaid = useTaxSaid();
  const { none } = words;
  const own = money.lines.get(line.key);
  const price = { money: line.counts ? money : NOT_ASKED, of: own?.cost ?? null, none };
  return (
    <>
      <td data-of="price">
        <BomRateSaid {...{ line, money, words, acts }} name={words.name(line, say)} />
      </td>
      {money.none ? null : (
        <>
          <td data-of="price">
            <BomPrice {...price} part="amount" />
          </td>
          <td data-of="price">
            <BomFigure said={taxSaid(own?.terms?.taxPct ?? null)} none={none} />
          </td>
          <td data-of="total">
            <BomPrice {...price} part="total" />
          </td>
        </>
      )}
    </>
  );
}

/** A line that is not bought has no amount to wait for. */
const NOT_ASKED = { sums: { kind: 'empty' } } as const;

/** A line of the BOM as a row of the laptop's table. */
export function BomRow(facts: LineFacts) {
  const { line, words, say, opens, money, acts } = facts;
  const { none } = words;
  const beside = besideOf(line);
  // Ordered in rolls, what the drawing needs is still in metres: each says its own unit.
  const inOwn = (count: number) =>
    line.holds === null || line.line === null
      ? say.number(count)
      : words.change.amount(count, line.line.unit, say);
  const onClick = ({ target }: MouseEvent) => {
    const control = target instanceof Element && target.closest('button, input, label') !== null;
    if (!control) acts.openLine(line.key);
  };
  return (
    <tr
      data-line={line.key}
      data-off={!line.counts}
      data-may={opens}
      onClick={opens ? onClick : undefined}
    >
      <td>
        <Tick {...facts} />
      </td>
      <th scope="row">
        <Opener {...facts}>
          {money === null || beside === '' ? null : <small>{beside}</small>}
        </Opener>
      </th>
      <td data-of="count">
        <BomFigure said={line.qty === null ? null : inOwn(line.qty)} none={none} />
      </td>
      <td data-of="count">
        <BomFigure said={line.wastage ? inOwn(line.wastage) : null} none={none} />
      </td>
      <td data-of="order">{say.number(line.order)}</td>
      <td>{words.unitOf(line, say)}</td>
      {money === null ? (
        <>
          <td data-of="word">
            <BomFigure said={line.make} none={none} />
          </td>
          <td data-of="word">
            <BomFigure said={line.words.note ?? null} none={none} />
          </td>
        </>
      ) : (
        <MoneyCells {...facts} money={money} />
      )}
    </tr>
  );
}

/**
 * "79 + 8 + 30 = ", before what is ordered: what the drawing needs, what is cut away, what a person adds. Of
 * what is ordered in rolls it says its own unit: "22 + 30 m = ".
 */
function sumOf(line: ShownLine, words: BomWords, { number }: BomFigures): string {
  const { qty, wastage, base, by, order, holds } = line;
  if (qty === null) return '';
  const extra = holds === null ? order - base : by;
  const parts = [
    ...(wastage ? [` + ${number(wastage)}`] : []),
    ...(extra === 0 ? [] : [extra > 0 ? ` + ${number(extra)}` : ` − ${number(-extra)}`]),
  ];
  const sum = `${number(qty)}${parts.join('')}`;
  if (holds !== null) return `${sum} ${words.unit(line.line.unit, base + by)} = `;
  return parts.length === 0 ? '' : `${sum} = `;
}

type ItemMoney = Pick<LineFacts, 'line' | 'words' | 'say' | 'acts'> & { money: BomMoney };

/** After how many are bought: what one costs, and its tax. A line that is not bought asks for no rate. */
function ItemRate({ line, money, words, say, acts }: ItemMoney) {
  const taxSaid = useTaxSaid();
  const { rate = null, taxPct = null } = money.lines.get(line.key)?.terms ?? {};
  if (rate === null && !(line.counts && money.mayType)) return null;
  const taxed = rate === null ? null : taxSaid(taxPct);
  return (
    <span className="hg-bom-priced">
      , <BomRateSaid {...{ line, money, words, acts }} name={words.name(line, say)} />
      {taxed === null ? null : `, ${words.money.taxOf(money.tax.name, taxed)}`}
    </span>
  );
}

/** What the line costs, at the end of its block; without a rate, nothing. */
function ItemPrice({ line, money, words }: Omit<ItemMoney, 'say' | 'acts'>) {
  const cost = money.lines.get(line.key)?.cost ?? null;
  const waits = money.sums.kind === 'loading' && !money.none;
  if (!line.counts || (cost === null && !waits)) return null;
  return (
    <span className="hg-bom-item-price">
      <BomPrice money={money} of={cost} part="amount" none={words.none} />
    </span>
  );
}

/** The same line on a phone, one block: "86 + 9 = 95 m" where more is bought than the drawing needs. */
export function BomItem(facts: LineFacts) {
  const { line, words, say, money, acts } = facts;
  const said = besideOf(line);
  return (
    <li className="hg-bom-item" data-line={line.key} data-off={!line.counts} data-may={facts.opens}>
      <Tick {...facts} />
      <div>
        <Opener {...facts} />
        <span className="hg-bom-sum">
          {sumOf(line, words, say)}
          {say.number(line.order)} {words.unitOf(line, say)}
          {money === null ? null : <ItemRate {...{ line, money, words, say, acts }} />}
        </span>
        {said === '' ? null : <small>{said}</small>}
      </div>
      {money === null ? null : <ItemPrice {...{ line, money, words }} />}
    </li>
  );
}
