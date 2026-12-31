'use client';
import type { SteelRoofMoves, SteelScreen, SteelTapView } from '@raylinea/data/react';
import type { SteelTap } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, ShellGlyph } from '@raylinea/ui';
import type { Ref } from 'react';
import { StudioSteelPartFoot } from './StudioSteelPartFoot';

/**
 * Taps on the 3D that mark a thing of a roof's floor:
 * the button on a sheet that starts them, the line at the top that says where to tap, and the foot
 * with *Undo* (each tap one) and *Done*, which brings the sheet back. One kind at a time.
 */

/** The button on a sheet that starts the taps, with what the floor keeps of it beside it. */
export function SteelTapButton({
  tap,
  said,
  moves,
  words,
}: {
  tap: SteelTap;
  /** What is marked now: "2 drains marked", "Tapped on the roof". */
  said: string;
  moves: Pick<SteelRoofMoves, 'openTap'>;
  words: StudioCanvasWords;
}) {
  return (
    <div className="hg-steel-ask-row hg-steel-tap-row">
      <ShellGlyph name="pin" size="md" tone="current" />
      <span className="hg-steel-more-said">
        <span>{said}</span>
      </span>
      <Button variant="ghost" size="sm" onClick={() => moves.openTap(tap)}>
        {words.steel.taps.start(tap)}
      </Button>
    </div>
  );
}

/**
 * The foot while taps run: *Undo*, how many are marked (or why the last tap kept nothing), *Done*. Before
 * a line of screws is tapped, *I cannot see them* stands in what is marked (`R13`): the purlins' sheet
 * comes back with its slider at the start, and its note stays to be set.
 */
export function StudioSteelTapFoot({
  tap,
  moves,
  words,
  canUndo,
  onUndo,
  onDone,
  footRef,
}: {
  tap: SteelTapView;
  moves: Pick<SteelRoofMoves, 'tapBack'>;
  words: StudioCanvasWords;
  canUndo: boolean;
  onUndo: () => void;
  onDone: () => void;
  footRef: Ref<HTMLElement> | null;
}) {
  const own = words.steel.taps;
  const hint = own.hint(tap.tap, tap.second);
  const unseen = tap.tap === 'screws' && tap.marked === 0 && tap.refused === null;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card hg-steel-tap-foot"
      data-part="steel-tap"
      data-wide="true"
      aria-label={hint}
    >
      <StudioSteelPartFoot
        canUndo={canUndo || tap.waits}
        words={words}
        said={
          unseen ? (
            <span className="hg-steel-tap-said">
              <Button variant="ghost" size="md" onClick={onDone}>
                {own.unseen}
              </Button>
            </span>
          ) : (
            <span className="hg-steel-tap-said" aria-live="polite">
              {tap.refused === null ? own.marked(tap.marked) : own.refused(tap.tap, tap.refused)}
            </span>
          )
        }
        onUndo={() => {
          // The first of a line goes first; else the design's own Undo takes the last tap kept.
          if (!moves.tapBack()) onUndo();
        }}
        onDone={onDone}
      />
    </section>
  );
}

/** The line at the top while taps run: where to tap now. */
export function StudioSteelTapLine({
  steel,
  words,
}: {
  steel: Pick<SteelScreen, 'here' | 'roofs'>;
  words: StudioCanvasWords;
}) {
  const tap = steel.roofs.tap;
  if (!steel.here || tap === null) return null;
  return (
    <p className="hg-studio-glass hg-studio-hint" role="status">
      {words.steel.taps.hint(tap.tap, tap.second)}
    </p>
  );
}
