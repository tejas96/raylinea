'use client';
import type { PanelsMoves, PanelsSunView, SunMoves } from '@raylinea/data/react';
import type { StudioView } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, IconButton, SegmentedControl, ShellGlyph, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { useDoneKeeps } from '../hooks/use-done-keeps';
import { type NumberEntryPick, StudioNumberLine } from './StudioNumberLine';

const SHOWS = ['panels', 'roof'] as const;

/** The card's line: that it is worked out, what the whole roof shows, or how many are under the limit. */
function saidOf(
  { show, under, count, locked, mates, waits }: PanelsSunView,
  words: StudioCanvasWords['panel'],
  editable: boolean,
  limit: string,
): string | null {
  if (waits !== null) return words.sunWaits(waits);
  if (show === 'roof') return words.sunRoofLine;
  if (!editable || under === null) return null;
  const stay = locked === 0 ? [] : [words.sunLocked(locked)];
  const more = mates === 0 ? [] : [words.matesGo(mates)];
  return [words.sunUnder(under, count, limit), ...stay, ...more].join(' ');
}

/**
 * The sun on each panel: the roof wears the sun's colours, the key says what
 * they stand for, a limit on its slider marks the panels under it, and one yes takes them out: the card asks
 * only then. A reader sees the colours and the key alone.
 */
export function StudioPanelsSun({
  sun,
  sunMoves,
  moves,
  words,
  entry,
  editable,
  view,
  onView,
  footRef,
}: {
  sun: PanelsSunView;
  sunMoves: SunMoves;
  moves: PanelsMoves;
  words: StudioCanvasWords;
  entry: NumberEntryPick;
  editable: boolean;
  view: StudioView;
  onView: (view: StudioView) => void;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const { panel } = words;
  const percent = (value: number) => panel.sunShare(format.number(value));
  const { show, below, takes, least, most } = sun;
  const roof = show === 'roof';
  const take = useDoneKeeps(sunMoves.removeShady);
  const title = panel.sunTitle(show, editable && takes > 0);
  const said = saidOf(sun, panel, editable, percent(below));
  const flat = view === 'top';
  const limit = editable && !roof;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card"
      data-part="sun"
      aria-label={title}
    >
      <div className="hg-panels-head">
        <span className="hg-panels-names">
          <span className="hg-panels-title">{title}</span>
          {said === null ? null : (
            <span className="hg-panels-line" role="status">
              {said}
            </span>
          )}
        </span>
        {/* The tools step aside for the card: it carries the one way to see the colours in 3D. */}
        <IconButton
          label={flat ? words.threeDView : words.topView}
          variant="ghost"
          onClick={() => onView(flat ? '3d' : 'top')}
        >
          <ShellGlyph name={flat ? 'box' : 'grid'} size="md" />
        </IconButton>
        <IconButton label={words.closeCard} variant="ghost" onClick={moves.close}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </div>
      <div className="hg-panels-sun-key">
        <SegmentedControl
          value={show}
          ariaLabel={panel.sunTool}
          options={SHOWS.map((each) => ({ value: each, label: panel.sunShow(each) }))}
          onChange={(value) => {
            const next = SHOWS.find((each) => each === value);
            if (next !== undefined) sunMoves.showSun(next);
          }}
        />
        <span className="hg-panels-sun-scale">
          <span>{percent(least)}</span>
          <span className="hg-studio-key" data-sun="true">
            <span className="hg-studio-key-bar" />
          </span>
          <span>{percent(most)}</span>
        </span>
      </div>
      {limit ? (
        <div className="hg-panels-sun-limit">
          <StudioNumberLine
            name={panel.sunBelow}
            text={percent}
            slide={{ value: below, min: least, max: most, step: 1 }}
            typed={{
              of: 'figure',
              ...{ value: below, min: least, max: most, step: 1, unit: '%' },
              back: (typed) => typed,
            }}
            {...{ entry, words }}
            onSlide={sunMoves.sunBelow}
            onKeep={() => {}}
            onSet={sunMoves.sunBelow}
          />
          {/* Its place stays while the slider is held: nothing under a finger changes its size. */}
          <Button variant="secondary" size="md" disabled={takes === 0} onClick={take}>
            {panel.sunTake(takes)}
          </Button>
        </div>
      ) : null}
    </section>
  );
}
