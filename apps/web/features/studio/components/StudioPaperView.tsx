'use client';
import type { TranslatedText } from '@raylinea/contracts';
import { Button } from '@raylinea/ui';
import {
  type CSSProperties,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { Working } from './StudioSteelTile';

/** The sheets as wide as their room, never wider than they are. */
function useFit() {
  const room = useRef<HTMLDivElement>(null);
  const sheets = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(false);
  const [fit, setFit] = useState<CSSProperties>();
  useEffect(() => {
    const [at, of] = [room.current, sheets.current];
    // Sheets are measured at their true size: they are made small only once they are drawn.
    if (!drawn || at === null || of === null) return;
    const watch = new ResizeObserver(() => {
      const scale = Math.min(1, at.clientWidth / of.offsetWidth);
      setFit({
        '--hg-paper-scale': scale,
        '--hg-paper-w': `${of.offsetWidth * scale}px`,
        '--hg-paper-h': `${of.offsetHeight * scale}px`,
      } as CSSProperties);
    });
    watch.observe(at);
    watch.observe(of);
    return () => watch.disconnect();
  }, [drawn]);
  return { room, sheets, fit, onDrawn: useCallback(() => setDrawn(true), []) };
}

type Sheets = (onDrawn: () => void) => ReactNode;

function FittedSheets({ sheetsOf }: { sheetsOf: Sheets }) {
  const { room, sheets, fit, onDrawn } = useFit();
  return (
    <div ref={room} className="hg-paper-room" aria-busy={fit === undefined}>
      {fit === undefined ? <Working now /> : null}
      <div className="hg-paper-fit" style={fit} data-drawn={fit !== undefined}>
        <div ref={sheets}>{sheetsOf(onDrawn)}</div>
      </div>
    </div>
  );
}

/** A paper on the screen, over everything: the sheets as they are printed, and what is done with them under it. */
export function StudioPaperView({
  paperId,
  title,
  closeWord,
  onClose,
  sheetsOf,
  children,
}: {
  /** Another paper is measured anew. */
  paperId: string;
  title: TranslatedText;
  closeWord: TranslatedText;
  onClose: () => void;
  sheetsOf: Sheets;
  /** What stands under the sheets: `said` first, then the acts that follow *Close*. */
  children: { readonly said: ReactNode; readonly acts: ReactNode };
}) {
  const page = useRef<HTMLDialogElement>(null);
  const [tabbed, setTabbed] = useState(false);
  useLayoutEffect(() => {
    const at = page.current;
    at?.showModal();
    // Closed before it goes: the focus goes back to where it came from only then.
    return () => at?.close();
  }, []);
  return (
    <dialog
      ref={page}
      className="hg-paper-view"
      aria-label={title}
      onClose={() => {
        // One that was closed and opened again in the same turn is not closed.
        if (page.current?.open !== true) onClose();
      }}
      // The studio under it hears no key: an Undo there would change the design that this paper is of.
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Tab') setTabbed(true);
      }}
      data-tabbed={tabbed}
    >
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: with a keyboard alone the sheets scroll from here */}
      <section className="hg-paper-scroll" aria-label={title} tabIndex={0}>
        <FittedSheets key={paperId} sheetsOf={sheetsOf} />
      </section>
      <div className="hg-paper-acts">
        {children.said}
        <Button variant="secondary" size="md" onClick={onClose}>
          {closeWord}
        </Button>
        {children.acts}
      </div>
    </dialog>
  );
}
