'use client';
import type { BomPaper } from '@raylinea/contracts';
import { bomPaperWords, pagedDocumentWords } from '@raylinea/i18n';
import { useI18n } from '@raylinea/i18n/react';
import { type DocumentSection, PagedDocument } from '@raylinea/ui/print';
import { type CSSProperties, useCallback, useMemo } from 'react';
import { PaperLanguage } from './PaperLanguage';
import { PaperSumRow } from './PaperSums';
import { paperTable } from './PaperTable';
import { PaperTitleBlock } from './PaperTitleBlock';
import { usePaperColumns } from './use-paper-columns';
import './paper.css';

/** From the edge of the sheet to what stands on it: a printer that holds the paper there cuts nothing. */
const MARGIN = 40;
const MARGIN_VAR = { '--hg-paper-margin': `${MARGIN}px` } as CSSProperties;
/** A short list fills the sheet in columns; one with rates, or with all the office asks, needs its width. */
const COLUMNS = { a4: 2, a3: 3 } as const;
/** The width of a number before a sentence, and of an amount beside a name. */
const LIST = { number: 30, amount: 118 } as const;

const READY = { kind: 'ready' } as const;

/** The BOM on paper as it is printed, sheet by sheet at its true size: on the screen and in the PDF the same. */
export function BomPaperSheets({ paper, onDrawn }: { paper: BomPaper; onDrawn?: () => void }) {
  return (
    <PaperLanguage>
      {/* The cut is of one paper: another is measured anew. */}
      <Sheets key={paper.id} paper={paper} onDrawn={onDrawn} />
    </PaperLanguage>
  );
}

function Sheets({ paper, onDrawn }: { paper: BomPaper; onDrawn?: () => void }) {
  const { t } = useI18n();
  const words = useMemo(() => bomPaperWords(t), [t]);
  const pagerWords = useMemo(() => pagedDocumentWords(t), [t]);
  const columns = usePaperColumns(paper, words);
  const sections = useMemo((): DocumentSection<number>[] => {
    const { groups, money, notDrawn, asks, notes } = paper;
    const under = columns.map(({ sum }) => sum);
    const items = groups.map((group, at) => {
      const { name, rows, sum } = group;
      // The sums of the whole paper stand under the last lines, never on a sheet of their own.
      const all = money !== null && at === groups.length - 1 ? words.sums(money) : [];
      return paperTable({
        id: `group-${at}`,
        rows,
        columns: columns.map(({ head, ...column }) => ({
          ...column,
          head: typeof head === 'function' ? head(group) : head,
        })),
        foot:
          sum === null && all.length === 0 ? null : (
            <>
              {sum === null ? null : (
                <PaperSumRow sum={words.sumOf(words.money.asPrinted(name), sum)} under={under} />
              )}
              {all.map((each) => (
                <PaperSumRow key={each.name} sum={each} under={under} grand />
              ))}
            </>
          ),
      });
    });
    const sentences = (id: string, head: string, said: readonly string[]) =>
      paperTable({
        id,
        rows: said.map((sentence, at) => ({ sentence, number: at + 1 })),
        columns: [
          { head: null, width: LIST.number, figure: true, of: ({ number }) => number },
          { head: <b>{head}</b>, width: null, of: ({ sentence }) => sentence },
        ],
      });
    return [
      ...items,
      paperTable({
        id: 'not-drawn',
        rows: notDrawn,
        columns: [
          { head: <b>{words.notDrawn}</b>, width: null, of: ({ name }) => name },
          { head: null, width: LIST.amount, figure: true, of: ({ amount }) => <b>{amount}</b> },
        ],
      }),
      sentences('asks', words.asks, asks),
      sentences('notes', words.notes, notes),
    ].filter(({ rows }) => rows?.length);
  }, [paper, columns, words]);
  const foot = useCallback(
    (sheet: number, sheets: number) => <PaperTitleBlock {...{ paper, words, sheet, sheets }} />,
    [paper, words],
  );
  const wide = paper.reader === 'office' || paper.money !== null;
  return (
    <PagedDocument
      className="hg-paper"
      style={MARGIN_VAR}
      audience="internal"
      orientation="landscape"
      paper={paper.size}
      margin={MARGIN}
      columns={wide ? 1 : COLUMNS[paper.size]}
      label={words.title(paper)}
      sections={sections}
      sheetFoot={foot}
      read={READY}
      words={pagerWords}
      onCut={onDrawn}
    />
  );
}
