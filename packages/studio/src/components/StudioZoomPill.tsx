'use client';
import type { ZoomEnds } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph } from '@raylinea/ui';
import { useEffect, useLayoutEffect, useRef } from 'react';

/**
 * Zoom in over Zoom out, one pill at the right column's foot (A8): at the camera's nearest, Zoom in
 * goes grey and says why; at its farthest, Zoom out does — never a dead button. A button greyed
 * while it held the focus (pressed with Enter up to the limit) keeps it, so its reason is heard.
 */
export function StudioZoomPill({
  ends,
  words,
  onZoomIn,
  onZoomOut,
}: {
  /** Which end of its zoom the camera stands at. */
  ends: ZoomEnds;
  words: StudioCanvasWords;
  onZoomIn: () => void;
  onZoomOut: () => void;
}) {
  const pill = useRef<HTMLSpanElement>(null);
  // Which of the two held the focus last; a greyed button is drawn afresh and would drop it.
  const focused = useRef<number | null>(null);
  const buttons = () => [...(pill.current?.querySelectorAll('button') ?? [])];
  useEffect(() => {
    const host = pill.current;
    if (host === null) return;
    const inn = (event: FocusEvent) => {
      const at = buttons().indexOf(event.target as HTMLButtonElement);
      focused.current = at < 0 ? null : at;
    };
    // Gone to another control: forgotten. Dropped with nowhere to go (the button redrawn): kept.
    const out = (event: FocusEvent) => {
      const to = event.relatedTarget;
      if (to instanceof Node && !host.contains(to)) focused.current = null;
    };
    host.addEventListener('focusin', inn);
    host.addEventListener('focusout', out);
    return () => {
      host.removeEventListener('focusin', inn);
      host.removeEventListener('focusout', out);
    };
  });
  const { nearest, farthest } = ends;
  // biome-ignore lint/correctness/useExhaustiveDependencies: a button greying or coming back is what redraws it
  useLayoutEffect(() => {
    const at = focused.current;
    const button = at === null ? undefined : buttons()[at];
    if (button !== undefined && document.activeElement !== button) button.focus();
  }, [nearest, farthest]);
  return (
    <span ref={pill} className="hg-studio-glass hg-studio-zoom-pill">
      <IconButton
        label={words.zoomIn}
        variant="ghost"
        disabled={nearest}
        disabledReason={nearest ? words.zoomInEnd : undefined}
        onClick={onZoomIn}
      >
        <ShellGlyph name="plus" size="md" />
      </IconButton>
      <IconButton
        label={words.zoomOut}
        variant="ghost"
        disabled={farthest}
        disabledReason={farthest ? words.zoomOutEnd : undefined}
        onClick={onZoomOut}
      >
        <ShellGlyph name="minus" size="md" />
      </IconButton>
    </span>
  );
}
