'use client';
import type { BomActs, BomShown, PaperAsk } from '@raylinea/data/react';
import type { MeasurementSystem, PaperReader } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, Menu, ShellGlyph } from '@raylinea/ui';
import { usePaperHands } from '../hooks/use-paper-hands';
import { useFilesLeave } from '../hooks/use-phone-files';
import { PaperFileActs, PaperSaid } from './StudioPaperFile';

/** What takes the BOM out of its window: the buttons under the list and those of a paper, each with its one line. */

export interface PaperFacts {
  readonly list: BomShown;
  readonly acts: BomActs;
  readonly words: StudioCanvasWords;
  readonly units: MeasurementSystem;
}

/** Why no paper can be asked for now; `null`: one can. */
export const paperOffOf = (
  { bom, coming, counting, papers }: BomShown,
  reader: PaperReader,
  { bom: words }: StudioCanvasWords,
) => {
  if (bom === null || coming || counting) return words.counting;
  return papers.empty.has(reader) ? words.papers.empty : null;
};

/** *Save PDF* and *Send*: under the card, and under the paper on the screen. */
export function PaperActs({ list, acts, words, units }: PaperFacts) {
  const hands = usePaperHands(units);
  const { printing, papers } = list;
  if (printing === null) return null;
  return (
    <PaperFileActs
      out={papers.card}
      off={paperOffOf(list, printing.reader, words)}
      words={words}
      onTake={(use) => acts.takePaper({ use, ...printing }, hands(use))}
    />
  );
}

/** *Excel* and *Print or send*, under the list. A person who sees what things cost says first whether the Excel does. */
export function BomFootActs({ list, acts, words, units }: PaperFacts) {
  const hands = usePaperHands(units);
  const leaves = useFilesLeave();
  const { money, papers } = list;
  const said = words.bom.papers;
  // The office's paper has each line that is on any.
  const off = paperOffOf(list, 'office', words);
  const facts = { disabled: off !== null, disabledReason: off ?? undefined };
  const take = (ask: PaperAsk) => acts.takePaper(ask, hands(ask.use));
  const excel = (withRates: boolean) =>
    take({ use: 'excel', reader: 'office', size: 'a4', withRates });
  const button = (onClick?: () => void) => (
    <Button
      variant="secondary"
      size="md"
      icon={<ShellGlyph name="download" size="md" />}
      loading={papers.foot.kind === 'making'}
      {...facts}
      onClick={onClick}
    >
      {said.excel}
    </Button>
  );
  return (
    <div className="hg-bom-out">
      <PaperSaid out={papers.foot} words={words} onAgain={take} />
      {money === null || money.unsaved === 0 ? null : <p>{said.unsavedRate(money.unsaved)}</p>}
      {leaves && (money === null || off !== null) ? button(() => excel(false)) : null}
      {leaves && money !== null && off === null ? (
        <Menu
          label={said.excel}
          align="start"
          trigger={button()}
          items={[
            { key: 'counts', label: said.counts, onSelect: () => excel(false) },
            { key: 'rates', label: said.rates, onSelect: () => excel(true) },
          ]}
        />
      ) : null}
      <Button
        variant="secondary"
        size="md"
        icon={<ShellGlyph name="printer" size="md" />}
        {...facts}
        onClick={() => acts.startPrint()}
      >
        {said.title}
      </Button>
    </div>
  );
}
