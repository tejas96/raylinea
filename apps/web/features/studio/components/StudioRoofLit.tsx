'use client';
import type { SunlessStudio } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { modelText, pointText, rimText } from './roof-marks-place';

/**
 * The side lit on the model: where it has a wall, the wall's face; along its edge, the
 * side itself. Its parapet height is set in the side's sheet.
 */
export function LitSide({ studio }: { studio: SunlessStudio }) {
  const side = studio.sideRows;
  if (side === null) return null;
  const edge = studio.scene.levels[side.roof]?.rim[side.side];
  if (edge === undefined) return null;
  const wall = side.parapetHeight;
  const top = edge.map((point) => ({ ...point, up: point.up + (wall?.value ?? 0) }));
  return (
    <svg className="hg-roof-lines" aria-hidden="true">
      {wall === null ? null : (
        <path
          className="hg-roof-side-face"
          data-pts={modelText([...edge, ...top.toReversed()])}
          data-closed="true"
        />
      )}
      <path className="hg-roof-side-lit" data-pts={modelText(top)} />
    </svg>
  );
}

/**
 * What the open roof crosses as it changes: the roof crossed is ringed in the check
 * colour, with a tag that names it. Allowed, and marked to check.
 */
export function Crossings({ studio, words }: { studio: SunlessStudio; words: StudioCanvasWords }) {
  const crossings = studio.sheetRows?.crossings ?? [];
  if (crossings.length === 0) return null;
  return (
    <>
      <svg className="hg-roof-lines" aria-hidden="true">
        {crossings.map((crossing) => {
          const rim = rimText(studio.scene.levels[crossing.roof]);
          return rim === undefined ? null : (
            <path
              key={`${crossing.kind}-${crossing.roof}`}
              className="hg-roof-crossed"
              data-pts={rim}
              data-closed="true"
            />
          );
        })}
      </svg>
      {crossings.map((crossing) => {
        const marks = studio.roofMarks[crossing.roof];
        if (marks === undefined) return null;
        return (
          <span
            key={`${crossing.kind}-${crossing.roof}`}
            className="hg-roof-at"
            data-at={pointText(marks.middle)}
            data-top={studio.scene.levels[crossing.roof]?.middleM ?? 0}
            data-tag="true"
          >
            <span className="hg-roof-tag" data-tone="check" role="status">
              {words.crossing(crossing)}
            </span>
          </span>
        );
      })}
    </>
  );
}
