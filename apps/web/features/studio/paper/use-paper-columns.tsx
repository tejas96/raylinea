import type { BomPaper } from '@raylinea/contracts';
import { PAPER_LANGUAGE, PERCENT_DECIMALS } from '@raylinea/domain';
import { type BomPaperWords, bomFiguresOf, type PaperSum } from '@raylinea/i18n';
import { type MarketFormat, useFormat } from '@raylinea/ui';
import { type ReactNode, useMemo } from 'react';
import type { PaperColumn } from './PaperTable';

type PaperGroup = BomPaper['groups'][number];
type PaperRow = PaperGroup['rows'][number];
type Money = NonNullable<BomPaper['money']>;

/** A column of the items: its head may be the group's own name, and a sum may stand under it. */
interface ItemColumn extends Omit<PaperColumn<PaperRow>, 'head'> {
  readonly head: ReactNode | ((group: PaperGroup) => ReactNode);
  readonly sum?: keyof Pick<PaperSum, 'amount' | 'tax' | 'total'>;
}

/** In dots of a sheet at its own size. The item takes what these leave. */
const WIDTH = {
  tick: 30,
  make: 120,
  note: 170,
  unit: 92,
  ordered: 118,
} as const;
/** The least a column of figures needs, for the word at its head. */
const LEAST = { qty: 56, wastage: 76, order: 82, money: 96 } as const;
/** A figure of the paper's small type, and the two sides of a cell. */
const FIGURE = 8.5;
const SIDES = 16;

/** As wide as the longest of these figures: a sum of crores is never broken, and a small one takes no room. */
const wideAs = (said: readonly string[], least: number): number =>
  Math.max(least, ...said.map(({ length }) => Math.ceil(length * FIGURE) + SIDES));

/** What a figure has where there is none. */
const NONE = '–';

/** The item as one run of words: its name, what it is exactly, and what a person changed of it. */
function Item({ row, beside }: { row: PaperRow; beside: readonly (string | null)[] }) {
  const more = beside.filter((word) => word !== null).join(', ');
  return (
    <>
      {row.name}
      {row.spec === null ? null : <span className="hg-paper-spec"> {row.spec}</span>}
      {row.labels.length === 0 ? null : (
        <span className="hg-paper-label"> {row.labels.join('. ')}</span>
      )}
      {more === '' ? null : <span className="hg-paper-beside">{more}</span>}
    </>
  );
}

function moneyColumns(
  { taxName, all }: Money,
  rows: readonly PaperRow[],
  words: BomPaperWords,
  { pack, money: printed, moneyPlain, withUnit }: MarketFormat,
): readonly ItemColumn[] {
  const { rate, amount, total, free, each, asPrinted } = words.money;
  const rateSaid = ({ money }: PaperRow) => {
    if (money === null) return NONE;
    if (money.rate === null) {
      return <span className="hg-paper-missing">{words.missing}</span>;
    }
    if (Number(money.rate) === 0) return free;
    const said = moneyPlain(money.rate);
    return money.per === null ? said : each(said, money.per);
  };
  const taxSaid = ({ money }: PaperRow) => {
    if (money === null) return NONE;
    if (money.taxPct !== null) {
      return withUnit(Number(money.taxPct), '%', { maximumFractionDigits: PERCENT_DECIMALS });
    }
    if (money.cost === null) return NONE;
    return <span className="hg-paper-missing">{words.missing}</span>;
  };
  const costSaid = (part: 'amount' | 'total') => (row: PaperRow) =>
    row.money?.cost ? moneyPlain(row.money.cost[part]) : NONE;
  const rates = rows.flatMap(({ money }) => (money?.rate ? [moneyPlain(money.rate)] : []));
  // The sum of all, to its last digit, is the longest of its column.
  const widthOf = (part: 'amount' | 'tax' | 'total') =>
    wideAs(
      all.cost === null ? [] : [printed(all.cost[part], { fractionDigits: pack.minorUnitDigits })],
      LEAST.money,
    );
  const summed = (part: 'amount' | 'tax' | 'total') =>
    ({ width: widthOf(part), figure: true, sum: part }) as const;
  return [
    { head: rate, width: wideAs(rates, LEAST.money), figure: true, of: rateSaid },
    { head: amount, ...summed('amount'), of: costSaid('amount') },
    { head: asPrinted(taxName), ...summed('tax'), of: taxSaid },
    { head: total, ...summed('total'), of: costSaid('total') },
  ];
}

/** The one count of a paper that is no office's and has no rates: what to order, or what stands at the site. */
const countHead = (reader: BomPaper['reader'], { qty, order }: BomPaperWords) =>
  reader === 'outside' ? qty : order;

/** The columns a reader of the paper needs, and with rates what each line costs. */
export function usePaperColumns(paper: BomPaper, words: BomPaperWords): readonly ItemColumn[] {
  const format = useFormat();
  return useMemo(() => {
    const { reader, money } = paper;
    const { number } = bomFiguresOf(format.pack, PAPER_LANGUAGE);
    const rows = paper.groups.flatMap((group) => group.rows);
    const office = reader === 'office';
    const priced = money !== null;
    /** Ordered in rolls, what the drawing needs is still in metres: each says its own unit. */
    const counted = (count: number | null, { countedIn }: PaperRow) => {
      if (count === null) return NONE;
      return countedIn === null ? number(count) : `${number(count)} ${countedIn}`;
    };
    // The money takes the columns of the make and the note: they stand under the item then.
    const makeApart = !priced && reader !== 'crew';
    const beside = ({ make, note, money: own }: PaperRow) =>
      priced ? [make, own?.supplier ?? null, note] : [];
    const tick: ItemColumn = {
      ...{ head: null, width: WIDTH.tick },
      of: () => <span className="hg-paper-tick" aria-hidden="true" />,
    };
    /** What the counts do not need of the sheet's width, they leave to the item. */
    const figures = (head: ReactNode, least: number, said: (row: PaperRow) => string) => ({
      ...{ head, width: wideAs(rows.map(said), least), figure: true },
      of: said,
    });
    const orderApart: readonly ItemColumn[] = [
      {
        ...figures(words.order, LEAST.order, ({ order }) => number(order)),
        of: ({ order }) => <b>{number(order)}</b>,
      },
      { head: words.unit, width: WIDTH.unit, of: ({ unit }) => unit },
    ];
    return [
      ...(reader === 'crew' ? [tick] : []),
      {
        ...{ head: ({ name }) => <b>{name}</b>, width: null },
        of: (row) => <Item row={row} beside={beside(row)} />,
      },
      ...(makeApart
        ? [{ head: words.make, width: WIDTH.make, of: ({ make }: PaperRow) => make ?? NONE }]
        : []),
      ...(office
        ? [
            figures(words.qty, LEAST.qty, (row) => counted(row.qty, row)),
            figures(words.wastage, LEAST.wastage, (row) => counted(row.wastage || null, row)),
          ]
        : []),
      ...(office || priced
        ? orderApart
        : [
            {
              ...{ head: countHead(reader, words), width: WIDTH.ordered, figure: true },
              of: ({ order, unit }: PaperRow) => (
                <b>
                  {number(order)} {unit}
                </b>
              ),
            },
          ]),
      ...(office && !priced
        ? [{ head: words.note, width: WIDTH.note, of: ({ note }: PaperRow) => note }]
        : []),
      ...(money === null ? [] : moneyColumns(money, rows, words, format)),
    ];
  }, [paper, words, format]);
}
