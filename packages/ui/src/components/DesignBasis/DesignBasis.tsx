import { usePageSize } from '../../utils/page-size';
import { useFormat } from '../MarketProvider/market-context';
import { PaperSheet } from '../ProposalPages/PaperSheet';
import { paperFrameOf } from '../ProposalPages/PaperSheet.frame';
import { basisPagesOf, namedOnce } from './DesignBasis.logic';
import type { DesignBasisProps } from './DesignBasis.types';

type Groups = ReturnType<typeof basisPagesOf>[number];

/** Each value beside its name and its source, under the title of its group; a name that goes on is said once. */
function Values({ groups, words }: Pick<DesignBasisProps, 'words'> & { groups: Groups }) {
  return (
    <table className="hg-db-values">
      <thead>
        <tr>
          <th scope="col">{words.name}</th>
          <th scope="col">{words.says}</th>
          <th scope="col">{words.from}</th>
        </tr>
      </thead>
      {groups.map(({ title, facts }) => (
        <tbody key={title}>
          <tr>
            <th className="hg-db-title" colSpan={3} scope="rowgroup">
              {title}
            </th>
          </tr>
          {namedOnce(facts).map(({ name, says, from, warns, under }) => (
            <tr key={`${name} ${says} ${from}`}>
              {under === 0 ? null : (
                <th rowSpan={under} scope="row">
                  {name}
                </th>
              )}
              <td colSpan={from === null ? 2 : 1} data-tone={warns ? 'warning' : undefined}>
                {says}
              </td>
              {from === null ? null : <td>{from}</td>}
            </tr>
          ))}
        </tbody>
      ))}
    </table>
  );
}

/** What the reader has to know of the values, and who signed the design. */
function End({ paper, words }: DesignBasisProps) {
  const format = useFormat();
  return (
    <div className="hg-db-end">
      <p className="hg-er-notes">{paper.notes.join(' ')}</p>
      <section>
        <h3>{words.signs}</h3>
        {words.signLines(paper, format.date).map(({ text, counts }) => (
          <p key={text} data-tone={counts ? undefined : 'warning'}>
            {text}
          </p>
        ))}
      </section>
    </div>
  );
}

/** The design basis report as it prints: every value that a design was worked out from, with its source. */
export function DesignBasis({ paper, words }: DesignBasisProps) {
  usePageSize({ paper: 'a4', orientation: 'portrait' });
  const format = useFormat();
  const { title } = words;
  const frame = paperFrameOf(paper, {
    head: [words.issued(paper), words.madeOn(paper.madeBy, format.date(paper.day))],
    madeWith: words.madeWith,
  });
  return (
    <div className="hg-pp-print">
      {basisPagesOf(paper.groups).map((groups, at, { length: count }) => (
        <div
          className="hg-pp-sheet hg-er hg-db"
          key={`${groups[0]?.title} ${groups[0]?.facts[0]?.says}`}
        >
          <PaperSheet
            {...frame}
            {...{ page: 'basis', title, label: title }}
            place={{ number: at + 1, count }}
          >
            <Values {...{ groups, words }} />
            {at + 1 === count ? <End {...{ paper, words }} /> : null}
          </PaperSheet>
        </div>
      ))}
    </div>
  );
}
