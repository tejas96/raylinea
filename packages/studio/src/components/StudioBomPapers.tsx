'use client';
import type { BomActs, BomShown, PaperAsk, PaperOut } from '@raylinea/data/react';
import type { MeasurementSystem, PaperReader } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, type ButtonProps, Menu, ShellGlyph } from '@raylinea/ui';
import { usePaperHands } from '../hooks/use-paper-hands';
import { useFilesLeave } from '../hooks/use-phone-files';
import { inPhoneWebView } from '../host/phone-host';
import { sharesFiles } from '../host/share-file';
import { Working } from './StudioSteelTile';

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

/** Where the last press stands. Empty it still stands there: a screen reader says what comes into a place it knows. */
export function PaperSaid({
  out,
  words,
  onAgain,
}: {
  out: PaperOut;
  words: StudioCanvasWords;
  onAgain: (ask: PaperAsk) => void;
}) {
  const { papers } = words.bom;
  return (
    <p className="hg-bom-paper-said" role="status">
      {out.kind === 'making' ? (
        <>
          <Working now />
          {papers.making(out.ask.use)}
        </>
      ) : null}
      {out.kind === 'made' ? papers.ready : null}
      {out.kind === 'failed' ? (
        <>
          {papers.trouble(out.why, out.ask.use)}
          <Button variant="ghost" size="md" onClick={() => onAgain(out.ask)}>
            {words.tryAgain}
          </Button>
        </>
      ) : null}
    </p>
  );
}

/** *Save PDF* and *Send*: under the card, and under the paper on the screen. */
export function PaperActs({ list, acts, words, units }: PaperFacts) {
  const hands = usePaperHands(units);
  const leaves = useFilesLeave();
  const { printing, papers } = list;
  const said = words.bom.papers;
  if (printing === null) return null;
  if (!leaves) return <p>{said.onComputer}</p>;
  const { card: out } = papers;
  const going = out.kind === 'making' ? out.ask.use : null;
  const off = paperOffOf(list, printing.reader, words);
  const actOf = (use: 'save' | 'send') => ({
    size: 'md' as const,
    loading: going === use,
    disabled: off !== null || (going !== null && going !== use),
    disabledReason: off ?? undefined,
    onClick: () => acts.takePaper({ use, ...printing }, hands(use)),
  });
  const sends = inPhoneWebView() || sharesFiles('application/pdf');
  return (
    <>
      <Button
        variant={sends ? 'secondary' : 'primary'}
        icon={<ShellGlyph name="download" size="md" />}
        {...actOf('save')}
      >
        {said.save}
      </Button>
      {sends ? (
        <Button variant="primary" icon={<ShellGlyph name="send" size="md" />} {...actOf('send')}>
          {said.send}
        </Button>
      ) : null}
    </>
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
  const button = (does: Pick<ButtonProps, 'onClick' | 'opener'>) => (
    <Button
      variant="secondary"
      size="md"
      icon={<ShellGlyph name="download" size="md" />}
      loading={papers.foot.kind === 'making'}
      {...facts}
      {...does}
    >
      {said.excel}
    </Button>
  );
  return (
    <div className="hg-bom-out">
      <PaperSaid out={papers.foot} words={words} onAgain={take} />
      {money === null || money.unsaved === 0 ? null : <p>{said.unsavedRate(money.unsaved)}</p>}
      {leaves && (money === null || off !== null) ? button({ onClick: () => excel(false) }) : null}
      {leaves && money !== null && off === null ? (
        <Menu
          label={said.excel}
          align="start"
          trigger={(opener) => button({ opener })}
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
