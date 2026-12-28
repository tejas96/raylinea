'use client';
import type { BomPaper } from '@raylinea/contracts';
import { Button, FloatHost } from '@raylinea/ui';
import {
  type CSSProperties,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { usePaperHands } from '../hooks/use-paper-hands';
import { BomPaperSheets } from '../paper/BomPaperSheets';
import { PaperActs, type PaperFacts, PaperSaid } from './StudioBomPapers';
import { Working } from './StudioSteelTile';

/** The sheets as wide as their room, never wider than they are. */
function useFit() {
  const room = useRef<HTMLDivElement>(null);
  const sheets = useRef<HTMLDivElement>(null);
  const [drawn, setDrawn] = useState(false);
  const [fit, setFit] = useState<CSSProperties>();
  useEffect(() => {
    const [at, of] = [room.current, sheets.current];
    // The pager measures its sheets at their true size: they are made small only once they are cut.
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

function FittedSheets({ paper }: { paper: BomPaper }) {
  const { room, sheets, fit, onDrawn } = useFit();
  return (
    <div ref={room} className="hg-bom-paper-room" aria-busy={fit === undefined}>
      {fit === undefined ? <Working now /> : null}
      <div className="hg-bom-paper-fit" style={fit} data-drawn={fit !== undefined}>
        <div ref={sheets}>
          <BomPaperSheets paper={paper} onDrawn={onDrawn} />
        </div>
      </div>
    </div>
  );
}

/** The paper on the screen, over everything: the sheets as they are printed, and what is done with them under it. */
export function StudioBomPaper({ paper, ...facts }: PaperFacts & { paper: BomPaper }) {
  const { list, acts, words, units } = facts;
  const hands = usePaperHands(units);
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
      className="hg-bom-paper"
      aria-label={words.bom.title}
      onClose={() => {
        // One that was closed and opened again in the same turn is not closed.
        if (page.current?.open !== true) acts.closePaper();
      }}
      // The studio under it hears no key: an Undo there would change the design that this paper is of.
      onKeyDown={(event) => {
        event.stopPropagation();
        if (event.key === 'Tab') setTabbed(true);
      }}
      data-tabbed={tabbed}
    >
      {/* biome-ignore lint/a11y/noNoninteractiveTabindex: with a keyboard alone the sheets scroll from here */}
      <section className="hg-bom-paper-scroll" aria-label={words.bom.title} tabIndex={0}>
        <FittedSheets key={paper.id} paper={paper} />
      </section>
      <div className="hg-bom-paper-acts">
        <PaperSaid
          out={list.papers.card}
          words={words}
          onAgain={(ask) => acts.takePaper(ask, hands(ask.use))}
        />
        <Button variant="secondary" size="md" onClick={acts.closePaper}>
          {words.closeCard}
        </Button>
        <FloatHost value={page}>
          <PaperActs {...facts} />
        </FloatHost>
      </div>
    </dialog>
  );
}
