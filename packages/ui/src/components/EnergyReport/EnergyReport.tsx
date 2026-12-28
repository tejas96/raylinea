import { bestMonth, lossesOneByOne } from '@raylinea/domain';
import type { ReactNode } from 'react';
import { usePageSize } from '../../utils/page-size';
import { useFormat } from '../MarketProvider/market-context';
import { ProposalSunBlock } from '../ProposalBlocks';
import { LossRows } from '../ProposalBlocks/LossRows';
import { MonthBars } from '../ProposalBlocks/MonthBars';
import { lossRowsOf } from '../ProposalBlocks/ProposalBlocks.losses';
import { PaperSheet, type PaperSheetProps } from '../ProposalPages/PaperSheet';
import type { EnergyReportProps } from './EnergyReport.types';

/** The year, large, with how big the design is. */
function ReportHead({ paper, words }: EnergyReportProps) {
  const format = useFormat();
  const { year, kw, panels, inverterKw, roofM2, kwhPerKw } = paper;
  return (
    <div className="hg-er-head">
      <p className="hg-er-year">
        <b>{format.number(year.kwh)}</b>
        <span>
          {words.first}
          <small>{words.eachKw(format.number(kwhPerKw))}</small>
        </span>
      </p>
      <p className="hg-er-size">
        <b>{words.size(format.withUnit(kw, 'kWp'), panels)}</b>
        {inverterKw === null ? null : (
          <span>{words.inverter(format.withUnit(inverterKw, 'kW'))}</span>
        )}
        {roofM2 === null ? null : (
          <span>{words.roofs(format.area(roofM2, format.pack.measurementSystem))}</span>
        )}
      </p>
    </div>
  );
}

function ReportMonths({ paper: { year }, words }: EnergyReportProps) {
  const format = useFormat();
  const { months } = year;
  if (months === null) return null;
  const names = format.monthNames('long');
  const each = months.map((kwh, month) => `${names[month]} ${format.number(kwh)}`);
  return (
    <section className="hg-pb hg-er-months" data-mode="paper">
      <h3>{words.months}</h3>
      <MonthBars
        monthly={months}
        peak={bestMonth(months)}
        figureOf={(month) => format.number(months[month] ?? 0)}
        narrow={false}
        label={`${words.months}: ${each.join('; ')}`}
      />
    </section>
  );
}

/** Every loss of the design by itself, as the studio lists them. */
function ReportLosses({ paper: { year, panels }, words }: EnergyReportProps) {
  const format = useFormat();
  const { losses } = year;
  if (losses === undefined) return null;
  const rows = lossRowsOf(
    {
      start: { name: words.start(losses.fromSun, panels), kwh: losses.startKwh },
      lines: lossesOneByOne(losses).map((line) => ({
        ...line,
        ...{ key: line.name, name: words.loss(line.name) },
      })),
      get: { name: words.get, kwh: year.kwh },
    },
    format,
  );
  return (
    <section className="hg-pb hg-pb-losses" data-mode="paper">
      <h3>{words.goes}</h3>
      <LossRows rows={rows} />
    </section>
  );
}

function ReportNumbers({ paper, words }: EnergyReportProps) {
  const format = useFormat();
  const numbers = words.numbers(paper, {
    number: (value) => format.number(value),
    percent: (value, digits) => `${format.number(value, { maximumFractionDigits: digits })}%`,
  });
  return (
    <ul className="hg-er-numbers">
      {numbers.map(({ value, name, why }) => (
        <li key={name}>
          <b>{value}</b>
          <span>{name}</span>
          <small>{why}</small>
        </li>
      ))}
    </ul>
  );
}

function PowerPage(facts: EnergyReportProps) {
  return (
    <>
      <ReportHead {...facts} />
      <ReportMonths {...facts} />
      <ReportLosses {...facts} />
      <ReportNumbers {...facts} />
      <p className="hg-er-notes">{facts.words.notes(facts.paper).join(' ')}</p>
    </>
  );
}

/** What each sheet of the report has round its body: the company, whose job it is, and who made it. */
function useSheet({ paper, words }: EnergyReportProps) {
  const format = useFormat();
  const { company, brandColour, day, madeBy, project, site } = paper;
  const { name, address, logoUrl } = company;
  return {
    company: { name, logoSrc: logoUrl ?? undefined, brandColour },
    address,
    head: (
      <span className="hg-er-of">
        <b>{words.title}</b>
        <span>{words.issued(paper)}</span>
        <span>{words.made(madeBy, format.date(day))}</span>
      </span>
    ),
    foot: [project, site].filter(Boolean).join(', '),
    madeWith: words.madeWith,
  } satisfies Partial<PaperSheetProps>;
}

/**
 * The energy report of a design as it prints: the sun and the shade on its roof, where its version keeps them, and
 * the power it makes. Held still, so the PDF is the same sheets over the same values as the screen.
 */
export function EnergyReport({ paper, words }: EnergyReportProps) {
  usePageSize({ paper: 'a4', orientation: 'portrait' });
  const sheet = useSheet({ paper, words });
  const { shade } = paper;
  const power = {
    ...{ page: 'power', title: words.power },
    body: <PowerPage paper={paper} words={words} />,
  };
  const pages: readonly (Pick<PaperSheetProps, 'page' | 'title'> & { body: ReactNode })[] =
    shade === null
      ? [power]
      : [
          {
            ...{ page: 'shade', title: words.sun.title },
            body: (
              <ProposalSunBlock
                mode="paper"
                sun={shade}
                words={words.sun}
                imagery={words.imagery}
              />
            ),
          },
          power,
        ];
  return (
    <div className="hg-pp-print">
      {pages.map(({ page, title, body }, at) => (
        <div className="hg-pp-sheet hg-er" key={page}>
          <PaperSheet
            {...sheet}
            {...{ page, title, still: true }}
            label={words.pageName(title, at + 1, pages.length)}
            place={{ number: at + 1, count: pages.length }}
          >
            {body}
          </PaperSheet>
        </div>
      ))}
    </div>
  );
}
