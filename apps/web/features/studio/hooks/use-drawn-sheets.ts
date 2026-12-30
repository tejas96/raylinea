'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { SheetsShown } from '@raylinea/data/react';
import { type DrawnSheet, PAPER_LANGUAGE } from '@raylinea/domain';
import {
  drawingFiguresOf,
  drawingHead,
  drawingWords,
  type StudioCanvasWords,
} from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { useDeferredValue, useMemo } from 'react';
import { usePaperRuntime } from './use-paper-runtime';

type Asked = Pick<SheetsShown, 'draw' | 'about'>;

/**
 * The sheets of the design in the papers' own language and the market's units; `null` until the first is made, and
 * where they cannot be made (`failed`). `old`: the design changed since, and they are made again.
 */
export function useDrawnSheets(of: Asked | null): {
  readonly sheets: readonly DrawnSheet[] | null;
  readonly failed: boolean;
  readonly old: boolean;
} {
  const { pack } = useFormat();
  const { t } = usePaperRuntime();
  const draw = of?.draw ?? null;
  const about = of?.about ?? null;
  const asked = useMemo(() => ({ draw, about }), [draw, about]);
  // A large design takes a while to draw: the window stands open before its first sheets do.
  const now = useDeferredValue<typeof asked | null>(asked, null);
  const made = useMemo(() => {
    if (now?.draw == null || now.about === null) return { sheets: null, failed: false };
    const figures = drawingFiguresOf(pack, PAPER_LANGUAGE, pack.measurementSystem);
    const head = drawingHead(t, figures, { day: Date.now(), version: null }, now.about);
    try {
      return { sheets: now.draw(head, drawingWords(t, figures)), failed: false };
    } catch (error) {
      // One design that cannot be drawn never takes the studio down with it.
      console.error('The drawings of the design could not be made', error);
      return { sheets: null, failed: true };
    }
  }, [now, pack, t]);
  return { ...made, old: now !== asked };
}

/** What is still awaited of the sheets; `null`: nothing. */
export function drawnWaitOf(
  coming: boolean,
  { sheets, failed, old }: ReturnType<typeof useDrawnSheets>,
  words: StudioCanvasWords['drawings'],
): TranslatedText | null {
  if (failed || !(coming || old || sheets === null)) return null;
  return sheets === null ? words.making : words.coming;
}
