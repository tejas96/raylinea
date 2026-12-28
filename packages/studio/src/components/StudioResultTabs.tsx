'use client';
import type { ResultScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { SegmentedControl } from '@raylinea/ui';

/** The parts of the Result step's window: the BOM, and the two signs. */
export function StudioResultTabs({
  at,
  words,
  result: { moves, approval },
}: {
  at: 'bom' | 'approval';
  words: StudioCanvasWords;
  result: {
    readonly moves: Pick<ResultScreen['moves'], 'openBom'>;
    readonly approval: { readonly moves: Pick<ResultScreen['approval']['moves'], 'open'> };
  };
}) {
  return (
    <span className="hg-result-tabs">
      <SegmentedControl
        fill
        ariaLabel={words.approval.tabs}
        value={at}
        options={[
          { value: 'bom', label: words.bom.title },
          { value: 'approval', label: words.approval.tab },
        ]}
        onChange={(to) => (to === 'bom' ? moves.openBom() : approval.moves.open())}
      />
    </span>
  );
}
