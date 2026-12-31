'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { type DrawnSheet, PAPER_LANGUAGE } from '@raylinea/domain';
import { drawingSheetName, type StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, ShellGlyph } from '@raylinea/ui';
import { DesignDrawing } from '@raylinea/ui/print';
import type { ReactNode } from 'react';
import { useSheetZoom } from '../hooks/use-sheet-zoom';
import { StudioFullView } from './StudioFullView';
import { StudioZoomPill } from './StudioZoomPill';

/** One sheet of the drawings over the whole screen: brought near by hand, and the next one a press away. */
export function StudioDrawingView({
  title,
  sheet,
  nth,
  count,
  logoUrl,
  pictures,
  words,
  toSheet,
  onClose,
  children,
}: {
  /** Of the list that it was opened from. */
  title: TranslatedText;
  sheet: DrawnSheet;
  /** Its place in that list, from 0. */
  nth: number;
  count: number;
  logoUrl: string | null;
  /** Those of the 3D by their names; a sheet of a sign has none. */
  pictures?: Readonly<Record<string, string>>;
  words: StudioCanvasWords;
  toSheet: (nth: number) => void;
  onClose: () => void;
  /** `said`: where a press for its file stands; `acts`: the buttons after *Close*. A sheet of a sign has neither. */
  children: { readonly said: ReactNode; readonly acts: ReactNode };
}) {
  const near = useSheetZoom();
  const { drawings } = words;
  const name = drawingSheetName(sheet);
  // The last sheet leads to the first: neither button is ever dead.
  const turn = (by: 1 | -1) => toSheet((nth + by + count) % count);
  const keys: Readonly<Record<string, () => void>> = {
    '+': () => near.zoom('in'),
    '=': () => near.zoom('in'),
    '-': () => near.zoom('out'),
    ArrowLeft: () => turn(-1),
    ArrowRight: () => turn(1),
  };
  return (
    <StudioFullView
      className="hg-drawing-view"
      title={title}
      onClose={onClose}
      onKey={(key) => {
        if (!near.move(key)) keys[key]?.();
      }}
    >
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: with a keyboard alone the sheet is moved from here */}
      <section ref={near.room} className="hg-drawing-room" aria-label={name} tabIndex={0}>
        <div ref={near.sheet} className="hg-drawing-near" lang={PAPER_LANGUAGE}>
          <DesignDrawing key={nth} {...{ sheet, logoUrl, pictures }} label={null} />
        </div>
        {near.ends.farthest ? <p className="hg-drawing-hint">{drawings.howToZoom}</p> : null}
        <StudioZoomPill
          ends={near.ends}
          words={words}
          onZoomIn={() => near.zoom('in')}
          onZoomOut={() => near.zoom('out')}
        />
      </section>
      <div className="hg-drawing-acts">
        {children.said}
        <IconButton label={drawings.previous} onClick={() => turn(-1)}>
          <ShellGlyph name="chevron-left" size="md" />
        </IconButton>
        <p role="status">{drawings.nth(nth + 1, count)}</p>
        <IconButton label={drawings.next} onClick={() => turn(1)}>
          <ShellGlyph name="chevron-right" size="md" />
        </IconButton>
        <Button variant="secondary" size="md" onClick={onClose}>
          {words.closeCard}
        </Button>
        <div className="hg-drawing-files">{children.acts}</div>
      </div>
    </StudioFullView>
  );
}
