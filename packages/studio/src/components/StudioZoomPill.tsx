'use client';
import type { ZoomEnds } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph } from '@raylinea/ui';

/**
 * Zoom in over Zoom out, one pill at the right column's foot (A8): at the camera's nearest, Zoom in
 * goes grey and says why; at its farthest, Zoom out does — never a dead button. A greyed
 * button keeps the focus, so its reason is heard.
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
  const { nearest, farthest } = ends;
  return (
    <span className="hg-studio-glass hg-studio-zoom-pill">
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
