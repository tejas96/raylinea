import type { BomCostAsk, BomMoneyWire, BomPaperContent, BomPaperWrite } from '@raylinea/contracts';
import { termsThatCount } from '@raylinea/domain';

type StoredRow = BomPaperContent['groups'][number]['rows'][number];

/** What a paper says that its device does not: whose it is, of what, and since when. */
export type PaperFacts = Pick<
  BomPaperContent,
  'day' | 'madeBy' | 'company' | 'project' | 'site' | 'design'
>;

/** Which version of the design a paper is of, and who signed it; neither for a page that sends no count. */
export type PaperOf = Pick<BomPaperContent, 'issue' | 'signs'>;

const rowsOf = ({ groups }: BomPaperWrite) =>
  groups.flatMap(({ group, rows }) => rows.map((row) => ({ group, ...row })));

/** What the server is asked to price: every row, in the order of the paper. */
export const askOfPaper = (write: BomPaperWrite): BomCostAsk => ({
  lines: rowsOf(write).map(({ group, priced: { thing, tax, amount } }) => ({
    ...{ group, counts: true, thing, tax, amount },
  })),
  design: null,
});

/** What one row costs. Who supplies it is the office's alone: no supplier reads another's name. */
function moneyOf(
  line: BomMoneyWire['lines'][number] | undefined,
  per: string | null,
  reader: BomPaperWrite['reader'],
): StoredRow['money'] {
  if (line === undefined) throw new Error('a row of the paper has no price of its own');
  const { rate, taxPct, supplier } = termsThatCount(line);
  return {
    ...{ rate, per, taxPct, cost: line.cost },
    supplier: reader === 'office' ? supplier : null,
  };
}

/** The paper as it is kept: the device's words and counts, the facts, and the money the server worked out. */
export function paperContentOf(
  write: BomPaperWrite,
  facts: PaperFacts,
  money: BomMoneyWire | null,
  of: PaperOf,
): BomPaperContent {
  const { groups, version: _version, withRates: _withRates, counted: _counted, ...shared } = write;
  let next = 0;
  return {
    ...shared,
    ...facts,
    ...of,
    groups: groups.map(({ group, name, rows }) => ({
      name,
      rows: rows.map(({ priced, ...row }) => ({
        ...row,
        money: money === null ? null : moneyOf(money.lines[next++], priced.per, write.reader),
      })),
      sum: sumIn(money, group),
    })),
    money: money && {
      ...{ currencyCode: money.currencyCode, taxName: money.tax.name },
      ...{ bos: money.bos, all: money.all },
      ...{ taxMissing: money.taxMissing, tooLarge: money.tooLarge },
    },
  };
}

function sumIn(money: BomMoneyWire | null, group: BomPaperWrite['groups'][number]['group']) {
  const sum = money?.groups.find((each) => each.group === group);
  return sum === undefined ? null : { cost: sum.cost, missing: sum.missing };
}
