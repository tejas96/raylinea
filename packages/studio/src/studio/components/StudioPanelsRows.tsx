'use client';
import type { PanelsScreen, RowListed } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Pressable, ShellGlyph, useFormat } from '@raylinea/ui';
import { type CSSProperties, memo, type Ref, useEffect, useId, useRef } from 'react';
import { useRadioKeys } from '../hooks/use-radio-panel';
import { StudioPanelHead } from './StudioPanelHead';
import { sunColour } from './sun-ramp-colour';

const PERCENT = 100;
/** The tool that opens the list, which takes the focus back. */
const ROWS_TOOL = '.hg-panels-rows-tool';

/** The row's panels side by side, each in the colour of its sun. */
const chipsOf = (chips: readonly number[]): string => {
  const step = PERCENT / chips.length;
  const stops = chips.map((at, i) => `${sunColour(at)} ${i * step}% ${(i + 1) * step}%`);
  return `linear-gradient(90deg, ${stops.join(', ')})`;
};

/**
 * Every row in one list, by roof: its panels in the colours of their sun, how
 * many, and the sun they keep. A tap picks it on the roof, where a small one is as easy to find as a long
 * one; a second tap closes the list, and the row's own bar stands there.
 */
export function StudioPanelsRows({
  panels,
  words,
  at,
  footRef,
}: {
  panels: Pick<PanelsScreen, 'list' | 'rowLit' | 'rowMoves' | 'moves'>;
  words: StudioCanvasWords;
  /** Beside its tool, or at an upright phone's foot, where `footRef` measures it. */
  at: 'beside' | 'foot';
  footRef: Ref<HTMLElement> | null;
}) {
  const { list, rowLit: picked, rowMoves, moves } = panels;
  const panel = useRef<HTMLDivElement>(null);
  const title = useId();
  const open = list !== null;
  useRadioKeys(panel, open, moves.close, () => document.querySelector(ROWS_TOOL));
  // A row picked on the roof shows in the list too.
  // biome-ignore lint/correctness/useExhaustiveDependencies: read again as another row is picked
  useEffect(() => {
    const at = panel.current?.querySelector('[role="radio"][aria-checked="true"]');
    at?.scrollIntoView({ block: 'nearest' });
  }, [picked, open]);
  if (list === null) return null;
  const { panel: said } = words;
  return (
    <section
      ref={footRef}
      className={`hg-studio-glass ${at === 'foot' ? 'hg-panels-card' : 'hg-studio-view-panel'} hg-panels-rows`}
      data-at={at}
      data-side-room={at === 'beside' ? '' : undefined}
      aria-labelledby={title}
    >
      <div className="hg-objects-list-top">
        <StudioPanelHead
          id={title}
          title={said.allRows}
          closeLabel={words.closeCard}
          onClose={moves.close}
        />
      </div>
      <div ref={panel} role="radiogroup" aria-labelledby={title} className="hg-panels-rows-all">
        {list.roofs.map(({ roof, name, rows }) => (
          <div key={roof} className="hg-panels-rows-roof">
            {list.roofs.length > 1 ? (
              <span className="hg-panels-rows-name">{words.sheetRoof(name)}</span>
            ) : null}
            {rows.map((each) => (
              <ListedRow
                key={each.id}
                row={each}
                picked={each.id === picked}
                words={said}
                onPick={rowMoves.pickRow}
                onOpen={moves.close}
              />
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

const ListedRow = memo(function ListedRow({
  row,
  picked,
  words,
  onPick,
  onOpen,
}: {
  row: RowListed;
  picked: boolean;
  words: StudioCanvasWords['panel'];
  onPick: (id: string) => void;
  onOpen: () => void;
}) {
  const format = useFormat();
  const { id, count, across, up, sunPercent, chips, locked } = row;
  const sun = sunPercent === null ? null : words.sunShare(format.number(sunPercent));
  return (
    <div className="hg-panels-listed" data-picked={picked}>
      <Pressable
        className="hg-roofs-row-pick"
        accessibilityRole="radio"
        accessibilityLabel={words.rowSaid(count, sun, locked)}
        accessibilityState={{ checked: picked }}
        onPress={() => (picked ? onOpen() : onPick(id))}
      />
      <span
        className="hg-panels-listed-chips"
        data-coming={sun === null}
        style={
          {
            '--chips': chips.length,
            ...(sun === null ? {} : { background: chipsOf(chips) }),
          } as CSSProperties
        }
        aria-hidden
      />
      <span className="hg-panels-listed-words" aria-hidden>
        <b>{words.panels(count)}</b>
        {up > 1 ? <span>{words.addSquare(up, across)}</span> : null}
        {locked ? <ShellGlyph name="lock" size="xs" tone="current" /> : null}
      </span>
      <span className="hg-panels-listed-sun" aria-hidden>
        {sun === null ? null : <ShellGlyph name="sun" size="xs" tone="current" />}
        {sun}
      </span>
      <span className="hg-panels-listed-opens" aria-hidden>
        {picked ? <ShellGlyph name="chevron-right" size="sm" tone="current" /> : null}
      </span>
    </div>
  );
});
