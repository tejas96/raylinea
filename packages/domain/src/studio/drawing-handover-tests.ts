import { saysCell, testsTable, tickCell, writeCell } from './drawing-handover-rows';
import { type HandoverWords, TESTED, type Tested } from './drawing-handover-words';
import type { DrawingWords } from './drawing-words';
import { grouped } from './grouped';
import type { HandoverCell, HandoverTable } from './handover-paper';
import { isSiteTick, SITE_TESTS, type SiteTest, type SiteTestOf } from './site-tests';

/** The tables of the test report: a row for each part of the plant, and a box for each of its tests. */

interface Words {
  readonly drawing: Pick<DrawingWords, 'none' | 'inverter'>;
  readonly own: HandoverWords;
}

const STANDS_IN: Readonly<Record<SiteTestOf['of'], Tested>> = {
  ...{ pit: 'pits', roof: 'places', ground: 'places', string: 'strings' },
  ...{ inverter: 'inverters', line: 'inverters' },
};

function testsTableOf(
  part: Tested,
  tests: readonly SiteTest[],
  { drawing, own }: Words,
): HandoverTable {
  const kinds = SITE_TESTS.filter((kind) => tests.some((test) => test.kind === kind));
  const cellOf = (test: SiteTest | undefined): HandoverCell => {
    if (test === undefined) return saysCell(drawing.none);
    return isSiteTick(test.kind) ? tickCell() : writeCell(own.limit(test.least, test.most));
  };
  const nameOf = (on: SiteTestOf) =>
    on.of === 'inverter' ? drawing.inverter(on.nth) : own.testOf(on);
  return testsTable(own.part[part], [...grouped(tests, ({ on }) => nameOf(on))], {
    note: part === 'places' && !kinds.includes('anchor_pull') ? null : own.how[part],
    columns: [
      { head: '', cellOf: ([name]) => saysCell(name) },
      ...kinds.map((kind) => ({
        head: own.test[kind],
        cellOf: ([, of]: readonly [string, readonly SiteTest[]]) =>
          cellOf(of.find((test) => test.kind === kind)),
      })),
    ],
  });
}

export function testTablesOf(tests: readonly SiteTest[], words: Words): readonly HandoverTable[] {
  const parts = grouped(tests, ({ on }) => STANDS_IN[on.of]);
  return TESTED.flatMap((part) => {
    const of = parts.get(part);
    return of === undefined ? [] : [testsTableOf(part, of, words)];
  });
}
