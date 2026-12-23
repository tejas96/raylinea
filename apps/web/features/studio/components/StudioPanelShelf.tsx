'use client';
import { PANEL_SIDE_MIN_MM } from '@raylinea/domain';
import { Button, ShellGlyph, useFormat } from '@raylinea/ui';
import { useEffect, useRef } from 'react';
import { radioWalk } from '../hooks/radio-walk';
import { usePickedInView } from '../hooks/use-picked-in-view';
import { StudioPanelCard } from './StudioPanelCard';
import type { PickerFacts } from './StudioPanelUse';

/** The next page is asked this many cards' widths before the shelf's end. */
const ASK_AHEAD = 3;
/** The shelf's waiting cards, while the first panels are read. */
const WAITING = ['a', 'b', 'c', 'd', 'e'];

/** The catalog could not be read: the design's own panel still stands beside it. */
function ShelfFailed({ moves, words }: PickerFacts) {
  return (
    <div className="hg-panel-failed" role="alert">
      <ShellGlyph name="cloud-off" size="md" />
      <b>{words.failed}</b>
      <span>{words.failedWhy}</span>
      <Button
        variant="secondary"
        size="sm"
        icon={<ShellGlyph name="retry" size="sm" />}
        onClick={moves.retry}
      >
        {words.retry}
      </Button>
    </div>
  );
}

/** No panel in the catalog carries the mark net metering asks for: said once, over the shelf. */
function ShelfNote({ picker, words }: PickerFacts) {
  const format = useFormat();
  // The open filter says it beside the mark's own switch.
  if (picker.unmarked === null || picker.state.filtering) return null;
  const { cellsFrom } = format.pack.panels.netMetering;
  return (
    <p className="hg-panel-note">
      <ShellGlyph name="alert-triangle" size="sm" tone="current" />
      {words.unmarked(picker.unmarked, cellsFrom === null ? null : format.date(cellsFrom))}
    </p>
  );
}

/**
 * The shelf (`T-M05-004`, S19): the panels in one row that scrolls sideways, read a page at a time as
 * a person nears its end. The arrows walk it and pick, as a group of radios does.
 */
export function StudioPanelShelf(facts: PickerFacts) {
  const { picker, moves, words } = facts;
  const { cards, picked, read, hasMore } = picker;
  const shelf = useRef<HTMLDivElement>(null);
  usePickedInView(shelf, picked?.key ?? null);
  const near = () => {
    const at = shelf.current;
    if (at === null || !hasMore) return;
    const card = at.firstElementChild?.clientWidth ?? 0;
    if (at.scrollWidth - at.scrollLeft - at.clientWidth < ASK_AHEAD * card) moves.morePanels();
  };
  // A shelf with room to spare asks for the next panels at once.
  // biome-ignore lint/correctness/useExhaustiveDependencies: the cards read are what make the room
  useEffect(near, [cards.length, hasMore]);
  // A wheel turned over the shelf moves it: a mouse has no sideways one.
  useEffect(() => {
    const at = shelf.current;
    if (at === null) return;
    const turned = (event: WheelEvent) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX)) return;
      event.preventDefault();
      at.scrollLeft += event.deltaY;
    };
    at.addEventListener('wheel', turned, { passive: false });
    return () => at.removeEventListener('wheel', turned);
  }, []);
  const walk = radioWalk(
    shelf,
    cards.map(
      ({ key }) =>
        () =>
          moves.pickPanel(key),
    ),
  );
  const longestMm = Math.max(PANEL_SIDE_MIN_MM, ...cards.map((card) => card.spec.lengthMm ?? 0));
  const stop = picked?.key ?? cards[0]?.key;
  const none = read.kind === 'ready' && cards.length === 0;
  return (
    <>
      <ShelfNote {...facts} />
      <div className="hg-panel-shelf-room">
        <div
          ref={shelf}
          className="hg-panel-shelf"
          role="radiogroup"
          aria-label={words.title}
          aria-busy={read.kind === 'loading'}
          onScroll={near}
        >
          {cards.map((card, i) => (
            <StudioPanelCard
              key={card.key}
              card={card}
              picker={picker}
              longestMm={longestMm}
              tabbable={card.key === stop}
              words={words}
              onPick={() => moves.pickPanel(card.key)}
              onKey={walk(i)}
            />
          ))}
          {read.kind === 'loading'
            ? WAITING.map((name) => (
                <span key={name} className="hg-panel-card" data-waiting="true" aria-hidden="true" />
              ))
            : null}
        </div>
        {read.kind === 'failed' ? <ShelfFailed {...facts} /> : null}
        {none ? (
          <div className="hg-panel-failed" role="status">
            <b>{words.noMatch}</b>
            <Button variant="secondary" size="sm" onClick={moves.clearFilter}>
              {words.clear}
            </Button>
          </div>
        ) : null}
      </div>
    </>
  );
}
