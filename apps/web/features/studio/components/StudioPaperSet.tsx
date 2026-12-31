'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { signsOnPapers } from '@raylinea/data/react';
import { DRAWING_READERS, type DrawingReader } from '@raylinea/domain';
import { Button, SegmentedControl, type ShellGlyphName } from '@raylinea/ui';
import { type PaperSetFacts, type PaperSetSeen, usePaperSetSeen } from '../hooks/use-paper-set';
import { PaperFileActs, PaperSaid } from './StudioPaperFile';
import { PaperLookRow, PaperReaders } from './StudioPaperPick';
import { PaperSetCompany } from './StudioPaperSetCompany';
import { PaperSetLacks, PaperSetList } from './StudioPaperSetList';
import { leftOutOf, StudioPaperSetView, unreadableOf } from './StudioPaperSetView';
import { ResultPageHead } from './StudioResultTabs';

const READER_GLYPH: Readonly<Record<DrawingReader, ShellGlyphName>> = {
  customer: 'house',
  discom: 'utility-pole',
  crew: 'hammer',
  workshop: 'wrench',
  engineer: 'briefcase',
  all: 'layers',
};

interface Facts extends PaperSetFacts {
  /** Reads the signs again; `null`: they are read, or on their way. */
  readonly signsAgain: (() => void) | null;
}
type Seen = Facts & { readonly seen: PaperSetSeen };

/** Before both signs: why a customer's drawings wait, and the way to the sign. */
function Waits({ result: { approval }, words, seen: { awaits } }: Seen) {
  if (awaits === null) return null;
  const { print } = words.drawings;
  return (
    <div className="hg-paper-set-waits">
      <p role="status">{print.awaits(awaits)}</p>
      <Button variant="secondary" size="md" onClick={() => approval.moves.open(awaits[0])}>
        {print.toSign}
      </Button>
    </div>
  );
}

/** Whether the BOM of the set has what things cost: only for a reader that may, and a person who may see it. */
function Rates({ result: { paperSet }, print: { reader }, words, seen: { ask } }: Seen) {
  const { choice, moves, rates } = paperSet;
  const { title, papers } = words.bom;
  if (ask?.bom !== true) return null;
  const shows = words.paperSet.bomShows(reader);
  return (
    <div className="hg-paper-set-rates">
      {rates === null ? null : (
        <SegmentedControl
          label={title}
          value={choice.withRates ? 'rates' : 'counts'}
          options={[
            { value: 'counts', label: papers.counts },
            { value: 'rates', label: papers.rates },
          ]}
          onChange={(picked) => moves.rates(picked === 'rates')}
        />
      )}
      {shows === null ? null : <p>{shows}</p>}
      {choice.withRates && rates !== null && rates.unsaved > 0 ? (
        <p data-tone="warning">{papers.unsavedRate(rates.unsaved)}</p>
      ) : null}
    </div>
  );
}

/** What the ticked papers say of the signs; `null` while it is not known, and where none of them names a sign. */
function signsLine({ result: { approval }, words, seen: { ask } }: Seen): TranslatedText | null {
  const saysIt = ask !== null && (ask.bom || ask.drawings.length > 0);
  const signs = saysIt ? signsOnPapers(ask.drawings, approval) : null;
  if (signs === null) return null;
  const { papers } = words.bom;
  const said = {
    all: papers.signed,
    some: words.drawings.print.someNotSigned,
    none: papers.notSigned,
  };
  return said[signs];
}

/** The buttons that take the papers with them, and what stands beside them. */
function Acts(facts: Seen) {
  const { result, signsAgain, words, seen } = facts;
  const set = result.paperSet;
  const out = set.shown === null ? set.out : ({ kind: 'idle' } as const);
  const rest = leftOutOf(set, words, () => seen.take('look'));
  return (
    <>
      <PaperSaid
        {...{ out, words, rest }}
        failed={unreadableOf(set, words)}
        onAgain={({ use }) => seen.take(use)}
      />
      {signsAgain === null ? null : (
        <p className="hg-paper-said" role="status">
          {words.drawings.print.signsUnread}
          <Button variant="ghost" size="md" onClick={signsAgain}>
            {words.tryAgain}
          </Button>
        </p>
      )}
      {out.kind === 'idle' && signsAgain === null ? <p>{signsLine(facts)}</p> : null}
      <div className="hg-side-acts">
        <PaperFileActs {...{ out, words, off: seen.off }} onTake={seen.take} />
      </div>
    </>
  );
}

/** *Print or send*: who the papers of the design are for, which of them go, and their one PDF. */
export function StudioPaperSet(props: Facts) {
  const { result, print, shown, words, units } = props;
  const seen = usePaperSetSeen(props);
  const facts = { ...props, seen };
  const { reader } = print;
  const { papers } = words.bom;
  const { print: said } = words.drawings;
  const { paperSet, drawings, moves, approval } = result;
  const { list, off } = seen;
  const making = paperSet.out.kind === 'making' ? paperSet.out.ask.use : null;
  return (
    <>
      <ResultPageHead
        title={papers.title}
        back={{ label: said.back, go: drawings.moves.closePrint }}
        words={words}
        onClose={moves.closeBom}
      />
      <div className="hg-side-body">
        <PaperReaders
          label={papers.whoFor}
          readers={DRAWING_READERS.map((each) => ({
            ...{ reader: each, name: said.reader[each], glyph: READER_GLYPH[each] },
          }))}
          now={reader}
          onPick={drawings.moves.print}
        />
        {reader === 'discom' ? (
          <PaperSetCompany
            {...{ set: paperSet, words, units }}
            signed={(approval.signed?.electric ?? null) !== null}
          />
        ) : null}
        <Waits {...facts} />
        <PaperLookRow
          name={words.paperSet.titleFor(reader)}
          said={off ?? papers.look}
          off={off !== null || (making !== null && making !== 'look')}
          making={making === 'look'}
          onLook={() => seen.take('look')}
        />
        {list === null ? null : (
          <>
            <PaperSetList key={reader} {...{ list, reader, words, moves: paperSet.moves }} />
            <Rates {...facts} />
            <PaperSetLacks {...{ list, result, words }} canRetry={shown.canRetry} />
          </>
        )}
      </div>
      <div className="hg-side-foot">
        <Acts {...facts} />
      </div>
      <StudioPaperSetView {...{ set: paperSet, words, units }} />
    </>
  );
}
