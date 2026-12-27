import type { BomPaper } from '@raylinea/contracts';
import type { BomPaperWords } from '@raylinea/i18n';
import { TenantMark, useFormat } from '@raylinea/ui';
import type { ReactNode } from 'react';

const LOGO_SIZE = 46;
/** The width kept for a logo, so what stands beside it is measured once, before the logo is there. */
const LOGO_ROOM = 92;

function Cell({ name, children, of }: { name: string; children: ReactNode; of?: 'approved' }) {
  return (
    <div className="hg-paper-cell" data-of={of}>
      <dt>{name}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** The foot of each sheet: whose paper it is, of what, which version, who made it, and which engineers signed it. */
export function PaperTitleBlock({
  paper,
  words,
  sheet,
  sheets,
}: {
  paper: BomPaper;
  words: BomPaperWords;
  sheet: number;
  sheets: number;
}) {
  const { withUnit, date } = useFormat();
  const { company, project, site, design, issue, madeBy, day, kw, money } = paper;
  return (
    <div className="hg-paper-foot">
      <div className="hg-paper-frame" aria-hidden="true" />
      <div className="hg-paper-block" data-issued={issue !== undefined}>
        <div className="hg-paper-company">
          <span
            data-logo={company.logoUrl !== null}
            style={company.logoUrl === null ? undefined : { width: LOGO_ROOM }}
          >
            <TenantMark
              logo={company.logoUrl ?? undefined}
              name={company.name}
              size={LOGO_SIZE}
              showName={false}
            />
          </span>
          <p>
            <b>{company.name}</b>
            {company.address === null ? null : <span>{company.address}</span>}
          </p>
        </div>
        <dl>
          <Cell name={words.project}>{words.projectOf(project, withUnit(kw, 'kW'))}</Cell>
          <Cell name={words.site}>{site ?? '–'}</Cell>
          <Cell name={words.madeBy}>{madeBy}</Cell>
          <Cell name={words.approved} of="approved">
            {words.signed(paper, date).map(({ text, counts }) => (
              <span key={text} data-counts={counts}>
                {text}
              </span>
            ))}
          </Cell>
        </dl>
        <div className="hg-paper-title">
          <span>{words.design(design)}</span>
          <h1>{words.title(paper)}</h1>
          <span>{words.basis(money !== null)}</span>
        </div>
        <dl data-of="sheet">
          {issue && <Cell name={words.job}>{issue.job}</Cell>}
          <Cell name={words.date}>{date(day)}</Cell>
          {issue && <Cell name={words.version}>{issue.version}</Cell>}
          <Cell name={words.sheet}>{words.sheetOf(sheet, sheets)}</Cell>
        </dl>
      </div>
      <p className="hg-paper-made-with">{words.madeWith}</p>
    </div>
  );
}
