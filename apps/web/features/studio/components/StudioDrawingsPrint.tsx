'use client';
import type { TranslatedText } from '@raylinea/contracts';
import {
  awaitedOf,
  type DrawingsShown,
  papersOf,
  type ResultScreen,
  signsOnPapers,
} from '@raylinea/data/react';
import {
  DRAWING_READERS,
  type DrawingReader,
  type DrawnSheet,
  PAPER_LANGUAGE,
} from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, type ShellGlyphName } from '@raylinea/ui';
import { drawingsTakeOf } from '../hooks/paper-taker';
import { StudioDrawingsPaper, viewsLeftOut } from './StudioDrawingsPaper';
import { PaperFileActs, PaperSaid } from './StudioPaperFile';
import { PaperLookRow, PaperReaders } from './StudioPaperPick';
import { ResultPageHead } from './StudioResultTabs';

const READER_GLYPH: Readonly<Record<DrawingReader, ShellGlyphName>> = {
  customer: 'house',
  all: 'layers',
};

interface Facts {
  readonly result: Pick<
    ResultScreen,
    'moves' | 'drawings' | 'drawingsPaper' | 'approval' | 'yearOpens'
  >;
  readonly print: NonNullable<DrawingsShown['print']>;
  /** Every sheet of the design; `null` until they are made. */
  readonly sheets: readonly DrawnSheet[] | null;
  /** Reads the signs again; `null`: they are read, or on their way. */
  readonly signsAgain: (() => void) | null;
  readonly words: StudioCanvasWords;
  /** Why no paper can be asked for now; `null`: it can. */
  readonly off: TranslatedText | null;
}

/** The papers that this reader gets, by their numbers and their names. */
function Papers({ sheets, print: { reader }, words }: Pick<Facts, 'sheets' | 'print' | 'words'>) {
  if (sheets === null) return null;
  const papers = papersOf(sheets, reader);
  const title = words.drawings.print.papers(reader, papers.length);
  return (
    <section className="hg-drawing-papers" aria-label={title}>
      <h3>{title}</h3>
      <ul lang={PAPER_LANGUAGE}>
        {papers.map(({ sheet }) => (
          <li key={sheet.code}>
            <b>{sheet.code}</b>
            <span>{sheet.title}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** A customer's set before both signs: why it waits, the way to the sign, and what can go now. */
function Waits({
  result: { approval, moves, yearOpens },
  awaits,
  words,
}: Pick<Facts, 'result' | 'words'> & { awaits: NonNullable<ReturnType<typeof awaitedOf>> }) {
  const { print } = words.drawings;
  return (
    <>
      <p role="status">{print.awaits(awaits)}</p>
      <div className="hg-side-acts">
        {yearOpens ? (
          <Button variant="secondary" size="md" onClick={moves.openEnergy}>
            {words.energy.report}
          </Button>
        ) : null}
        <Button variant="primary" size="md" onClick={() => approval.moves.open(awaits[0])}>
          {print.toSign}
        </Button>
      </div>
    </>
  );
}

/** What the papers of this reader say of the signs; empty while they are not known. */
function signsLine({ result: { approval }, print, sheets, words }: Facts): TranslatedText | null {
  const { papers } = words.bom;
  const signs = sheets && signsOnPapers(papersOf(sheets, print.reader), approval);
  if (signs === null) return null;
  const said = {
    all: papers.signed,
    some: words.drawings.print.someNotSigned,
    none: papers.notSigned,
  };
  return said[signs];
}

/** The buttons that take the paper with them, and what stands beside them. */
function Acts(facts: Facts) {
  const { result, print, signsAgain, words, off } = facts;
  const paper = result.drawingsPaper;
  const out = paper.shown === null ? paper.out : ({ kind: 'idle' } as const);
  const take = drawingsTakeOf(paper);
  const unread = signsAgain && { words: words.drawings.print.signsUnread, onAgain: signsAgain };
  const rest = unread ?? viewsLeftOut(paper, print.reader, words);
  return (
    <>
      <PaperSaid {...{ out, words, rest }} onAgain={take} />
      {out.kind === 'idle' && unread === null ? <p>{signsLine(facts)}</p> : null}
      <div className="hg-side-acts">
        <PaperFileActs
          {...{ out, words, off }}
          onTake={(use) => take({ use, reader: print.reader })}
        />
      </div>
    </>
  );
}

/** *Print or send* of the drawings: who they are for, which of them that reader gets, and the paper. */
export function DrawingsPrint(facts: Facts) {
  const { result, print, words, off } = facts;
  const { reader } = print;
  const { papers } = words.bom;
  const { print: said, tab } = words.drawings;
  const paper = result.drawingsPaper;
  const awaits = awaitedOf(print, paper);
  const making = paper.out.kind === 'making' ? paper.out.ask.use : null;
  return (
    <>
      <ResultPageHead
        title={papers.title}
        back={{ label: said.back, go: result.drawings.moves.closePrint }}
        words={words}
        onClose={result.moves.closeBom}
      />
      <div className="hg-side-body">
        <PaperReaders
          label={papers.whoFor}
          readers={DRAWING_READERS.map((each) => ({
            ...{ reader: each, name: said.reader[each], glyph: READER_GLYPH[each] },
          }))}
          now={reader}
          onPick={result.drawings.moves.print}
        />
        {awaits === null ? (
          <PaperLookRow
            name={tab}
            said={off ?? papers.look}
            off={off !== null || (making !== null && making !== 'look')}
            making={making === 'look'}
            onLook={() => drawingsTakeOf(paper)({ use: 'look', reader })}
          />
        ) : null}
        <Papers {...facts} />
      </div>
      <div className="hg-side-foot">
        {awaits === null ? <Acts {...facts} /> : <Waits {...{ result, awaits, words }} />}
      </div>
      <StudioDrawingsPaper {...{ paper, reader, words }} />
    </>
  );
}
