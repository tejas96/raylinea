'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { ResultScreen, SheetsTab } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, SegmentedControl, ShellGlyph } from '@raylinea/ui';

type Tab = 'bom' | SheetsTab | 'approval';

interface Facts {
  readonly at: Tab;
  readonly words: StudioCanvasWords;
  readonly result: Pick<ResultScreen, 'moves' | 'drawings' | 'approval'>;
}

/** The tabs between the BOM, the drawings, those of the workshop and the crew, and the two signs; the energy of a year stands alone. */
export function StudioResultTabs({ at, words, result: { moves, drawings, approval } }: Facts) {
  const ofSheets = (tab: SheetsTab) => ({
    ...{ value: tab, label: words.drawings.tabs[tab], open: () => drawings.moves.open(tab) },
  });
  const tabs: readonly { readonly value: Tab; readonly label: TranslatedText; open: () => void }[] =
    [
      { value: 'bom', label: words.bom.title, open: moves.openBom },
      ofSheets('drawings'),
      ofSheets('fabrication'),
      { value: 'approval', label: words.approval.tab, open: approval.moves.open },
    ];
  return (
    <span className="hg-result-tabs">
      <SegmentedControl
        fill
        ariaLabel={words.approval.tabs}
        value={at}
        options={tabs.map(({ value, label }) => ({ value, label }))}
        onChange={(to) => tabs.find(({ value }) => value === to)?.open()}
      />
    </span>
  );
}

/** The head of a page inside a window: its title between the way back and ×. */
export function ResultPageHead({
  title,
  back,
  words,
  onClose,
}: {
  title: string;
  /** `null`: it is the first page. */
  back: { readonly label: TranslatedText; readonly go: () => void } | null;
  words: Pick<StudioCanvasWords, 'closeCard'>;
  onClose: () => void;
}) {
  return (
    <div className="hg-panels-head hg-side-head">
      {back === null ? null : (
        <IconButton label={back.label} variant="ghost" onClick={back.go}>
          <ShellGlyph name="chevron-left" size="md" />
        </IconButton>
      )}
      <h2 tabIndex={-1}>{title}</h2>
      <IconButton label={words.closeCard} variant="ghost" onClick={onClose}>
        <ShellGlyph name="close" size="md" />
      </IconButton>
    </div>
  );
}

/** The head of a window beside the house: the tabs in place of its name, which is only spoken; and ×. */
export function ResultTabsHead({ title, ...facts }: Facts & { title: string }) {
  return (
    <div className="hg-panels-head hg-side-head">
      <h2 tabIndex={-1} className="hg-spoken-only">
        {title}
      </h2>
      <StudioResultTabs {...facts} />
      <IconButton
        label={facts.words.closeCard}
        variant="ghost"
        onClick={facts.result.moves.closeBom}
      >
        <ShellGlyph name="close" size="md" />
      </IconButton>
    </div>
  );
}
