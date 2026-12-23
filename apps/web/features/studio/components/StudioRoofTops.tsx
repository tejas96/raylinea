'use client';
import type { SunlessStudio } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { pointText } from './roof-marks-place';
import { lidarShown } from './StudioLidar';
import { Crossings, LitSide } from './StudioRoofLit';

/** On a side's sheet, the open roof's side lit, its wall's face shown. */
function OpenSideMarks({ studio, index }: { studio: SunlessStudio; index: number }) {
  const roof = studio.roofMarks[index];
  if (roof === undefined || studio.sheetPart.kind !== 'side') return null;
  return <LitSide studio={studio} marks={roof} />;
}

/**
 * The marks on the roofs in 3D: none on a roof at rest — a tap on the roof
 * itself opens its sheet, and the Roofs list opens it from the keyboard; the open roof wears a
 * blue ring and a soft fill. No arrow (the owner's word): its height, slope and walls are set in
 * its sheet. No outline, no length, no corner, no handle.
 */
export function StudioRoofTops({
  studio,
  words,
}: {
  studio: SunlessStudio;
  words: StudioCanvasWords;
}) {
  const open = studio.roofSheet?.roof ?? null;
  const editable = studio.editing.kind === 'editor';
  return (
    <>
      <svg className="hg-roof-lines" aria-hidden="true">
        {studio.roofMarks.map((roof, index) =>
          index === open ? (
            <g key={roof.id}>
              <path
                className="hg-roof-picked-fill"
                data-pts={roof.corners.map(pointText).join(';')}
                data-closed="true"
                data-top={studio.scene.levels[index]?.topM ?? 0}
              />
              <path
                className="hg-roof-picked-ring"
                data-pts={roof.corners.map(pointText).join(';')}
                data-closed="true"
                data-top={studio.scene.levels[index]?.topM ?? 0}
              />
            </g>
          ) : null,
        )}
      </svg>
      {/* In LiDAR the roof's pin says its height: no second label on it. */}
      {open === null || !editable || lidarShown(studio) ? null : (
        <OpenSideMarks studio={studio} index={open} />
      )}
      <Crossings studio={studio} words={words} />
    </>
  );
}
