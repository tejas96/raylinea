'use client';
import type { SunlessStudio } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Fragment } from 'react';
import { modelText, rimText } from './roof-marks-place';
import { lidarShown } from './StudioLidar';
import { Crossings, LitSide } from './StudioRoofLit';

/** On a side's sheet, the open roof's side lit, its wall's face shown. */
function OpenSideMarks({ studio, index }: { studio: SunlessStudio; index: number }) {
  if (studio.scene.levels[index] === undefined || studio.sheetPart.kind !== 'side') return null;
  return <LitSide studio={studio} />;
}

/**
 * The marks on the roofs in 3D: none on a roof at rest — a tap on the roof
 * itself opens its sheet, and the Roofs list opens it from the keyboard; the open roof wears a
 * blue ring and a soft fill, and with a face's sheet open that face alone does. No arrow (the owner's word): its height, slope and walls are set in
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
  // The ring runs on the roof's real edge: over a gable's ridge, down a shed's side.
  const rim = open === null ? undefined : rimText(studio.scene.levels[open]);
  const roofRing = rim === undefined ? [] : [rim];
  const rings = studio.faceRings.length > 0 ? studio.faceRings.map(modelText) : roofRing;
  return (
    <>
      <svg className="hg-roof-lines" aria-hidden="true">
        {rings.map((ring, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: a ring stays the same mark while its height slides
          <Fragment key={i}>
            <path className="hg-roof-picked-fill" data-pts={ring} data-closed="true" />
            <path className="hg-roof-picked-ring" data-pts={ring} data-closed="true" />
          </Fragment>
        ))}
      </svg>
      {/* In LiDAR the roof's pin says its height: no second label on it. */}
      {open === null || !editable || lidarShown(studio) ? null : (
        <OpenSideMarks studio={studio} index={open} />
      )}
      <Crossings studio={studio} words={words} />
    </>
  );
}
