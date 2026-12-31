'use client';
import type { SteadyStudio } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { useFormat } from '@raylinea/ui';
import { StudioFootNote } from './StudioFootNote';

/**
 * LiDAR's one note: Moved · Undo after a move, above the roof's sheet; or, once per opening, how
 * many roofs the system placed on the scan — a system value, so no Undo, and it goes by itself.
 */
export function LidarFootMessage({
  studio,
  words,
}: {
  studio: SteadyStudio;
  words: StudioCanvasWords;
}) {
  const format = useFormat();
  const { foot, moves } = studio.lidar;
  if (foot === null) return null;
  const moved = foot.kind === 'moved';
  const distance = moved ? format.roofHeight(foot.metres, studio.units) : '';
  return (
    <StudioFootNote
      className="hg-lidar-bar"
      tone="info"
      line={words.lidarFoot(foot, distance)}
      act={moved ? { label: words.undo, onPress: moves.undoMove } : null}
      close={null}
    />
  );
}
