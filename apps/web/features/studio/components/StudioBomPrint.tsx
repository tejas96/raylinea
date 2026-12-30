'use client';
import type { PaperChoice } from '@raylinea/data/react';
import { PAPER_READERS, PAPER_SIZES, type PaperReader } from '@raylinea/domain';
import { SegmentedControl, Select, type ShellGlyphName } from '@raylinea/ui';
import { useBomCardFocus } from '../hooks/use-bom-card-focus';
import { usePaperHands } from '../hooks/use-paper-hands';
import type { OverListFacts } from './StudioBomCard';
import { StudioBomPaper } from './StudioBomPaper';
import { PaperActs, type PaperFacts, paperOffOf } from './StudioBomPapers';
import { BomToolsAt } from './StudioBomTools';
import { PaperSaid } from './StudioPaperFile';
import { PaperLookRow, PaperReaders } from './StudioPaperPick';

const READER_GLYPH: Readonly<Record<PaperReader, ShellGlyphName>> = {
  office: 'briefcase',
  supplier: 'truck',
  crew: 'hammer',
};

/** *Print or send*: who the BOM is for, on what paper, and whether it has the rates. It changes nothing of the list. */
export function StudioBomPrint({
  choice,
  units,
  names,
  ...facts
}: OverListFacts &
  Pick<PaperFacts, 'units'> & {
    choice: PaperChoice;
    /** Each paper says who signed, or for which version where the design changed since; `null`: not known yet. */
    names: boolean | null;
  }) {
  const { list, words, acts } = facts;
  const { bom } = words;
  const { papers: said } = bom;
  const ref = useBomCardFocus('print');
  const hands = usePaperHands(units);
  const { money, papers } = list;
  const { card: out, shown } = papers;
  const making = out.kind === 'making' ? out.ask.use : null;
  // While its own paper is made it stays: the focus comes back to it when that paper is closed.
  const off =
    paperOffOf(list, choice.reader, words) !== null || (making !== null && making !== 'look');
  const paper = { list, acts, words, units };
  return (
    <aside ref={ref} className="hg-bom-card" aria-label={said.title} tabIndex={-1}>
      <div className="hg-panels-head hg-bom-head">
        <h2>{said.title}</h2>
        <BomToolsAt {...facts} said onClose={acts.closeCard} />
      </div>
      <div className="hg-bom-fields">
        <PaperReaders
          label={said.whoFor}
          readers={PAPER_READERS.map((reader) => ({
            ...{ reader, name: said.reader(reader), glyph: READER_GLYPH[reader] },
          }))}
          now={choice.reader}
          onPick={(reader) => acts.choosePaper({ reader })}
        />
        <Select
          label={said.size}
          placeholder={said.size}
          closeLabel={words.closeCard}
          value={choice.size}
          options={PAPER_SIZES.map((size) => ({ value: size, label: said.sizeOf(size) }))}
          onChange={(picked) => {
            const size = PAPER_SIZES.find((each) => each === picked);
            if (size !== undefined) acts.choosePaper({ size });
          }}
        />
        <div className="hg-bom-field">
          {money === null ? null : (
            <SegmentedControl
              label={bom.title}
              value={choice.withRates ? 'rates' : 'counts'}
              options={[
                { value: 'counts', label: said.counts },
                { value: 'rates', label: said.rates },
              ]}
              onChange={(picked) => acts.choosePaper({ withRates: picked === 'rates' })}
            />
          )}
          <p>{said.shows(choice.reader)}</p>
          {choice.withRates && money !== null && money.unsaved > 0 ? (
            <p data-tone="warning">{said.unsavedRate(money.unsaved)}</p>
          ) : null}
        </div>
        <PaperLookRow
          name={bom.title}
          said={said.look}
          off={off}
          making={making === 'look'}
          onLook={() => acts.takePaper({ use: 'look', ...choice }, hands('look'))}
        />
      </div>
      <div className="hg-bom-card-foot hg-bom-paper-foot">
        <PaperSaid out={out} words={words} onAgain={(ask) => acts.takePaper(ask, hands(ask.use))} />
        {out.kind === 'idle' && names !== null ? (
          <p>{names ? said.signed : said.notSigned}</p>
        ) : null}
        <PaperActs {...paper} />
      </div>
      {shown === null ? null : <StudioBomPaper {...paper} paper={shown} />}
    </aside>
  );
}
