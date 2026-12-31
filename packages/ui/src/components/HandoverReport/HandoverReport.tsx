import { usePageSize } from '../../utils/page-size';
import type { PagedTable } from '../../utils/paper-pages';
import { useFormat } from '../MarketProvider/market-context';
import { PaperSheet } from '../ProposalPages/PaperSheet';
import { paperFrameOf } from '../ProposalPages/PaperSheet.frame';
import { handoverPagesOf, inColumns, type TableHead } from './HandoverReport.logic';
import type { HandoverReportProps } from './HandoverReport.types';

type Cell = HandoverReportProps['paper']['tables'][number]['rows'][number][number];

/** What a cell says, over the room that a person writes in; a tick has a box of its own. */
function Said({ says, write }: Cell) {
  if (write === null) return says;
  return (
    <span className="hg-ho-write" data-write={write}>
      {says === '' ? null : <small>{says}</small>}
    </span>
  );
}

/** Its columns are named where they have heads. */
function Table({ of: { look, title, note, heads }, rows }: PagedTable<TableHead, readonly Cell[]>) {
  return (
    <section className="hg-ho-part">
      <h3>{title}</h3>
      {note === null ? null : <p>{note}</p>}
      <table className="hg-ho-table" data-look={look}>
        {heads.length === 0 ? null : (
          <thead>
            <tr>
              {inColumns(heads).map(({ nth, cell }) => (
                <th key={nth} scope="col">
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map((cells) => (
            <tr key={cells.map(({ says }) => says).join(' ')}>
              {inColumns(cells).map(({ nth, cell }) => (
                <td key={nth}>
                  <Said {...cell} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

/** A paper that goes with a plant once it is built, as it prints: the O&M manual, the test report or the work completion report. */
export function HandoverReport({ paper, words }: HandoverReportProps) {
  usePageSize({ paper: 'a4', orientation: 'portrait' });
  const format = useFormat();
  const title = words.titleOf(paper.what);
  const frame = paperFrameOf(paper, {
    head: [words.issued(paper), words.madeOn(paper.madeBy, format.date(paper.day))],
    madeWith: words.madeWith,
  });
  return (
    <div className="hg-pp-print">
      {handoverPagesOf(paper).map((tables, at, { length: count }) => (
        <div
          className="hg-pp-sheet hg-er hg-ho"
          key={`${tables[0]?.of.title} ${tables[0]?.rows[0]?.[0]?.says}`}
        >
          <PaperSheet
            {...frame}
            {...{ page: 'handover', title, label: title }}
            place={{ number: at + 1, count }}
          >
            {at > 0 || paper.lacks.length === 0 ? null : (
              <div className="hg-ho-lacks">
                {paper.lacks.map((lack) => (
                  <p key={lack}>{lack}</p>
                ))}
              </div>
            )}
            {tables.map((table) => (
              <Table key={table.of.title} {...table} />
            ))}
            {at + 1 === count ? <p className="hg-er-notes">{paper.notes.join(' ')}</p> : null}
          </PaperSheet>
        </div>
      ))}
    </div>
  );
}
