'use client';
import type { PanelsScreen } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph, useFormat } from '@raylinea/ui';
import type { ReactNode } from 'react';
import { StudioPanelsAdd } from './StudioPanelsAdd';
import { StudioPanelsRows } from './StudioPanelsRows';

/**
 * The Panels step's own tools, first in the row at the foot: several rows
 * picked with a box, the sun on each panel, and Safety and free space. A reader has the sun alone. In 3D
 * the Sun tool is the time strip's, as in every step, in the same place: no tool moves as the view turns.
 */
export function StudioPanelsTools({
  panels,
  sun,
  editable,
  rests,
  words,
}: {
  panels: Pick<
    PanelsScreen,
    'here' | 'picking' | 'moves' | 'rowCount' | 'safety' | 'safetyMoves' | 'sunMoves'
  >;
  /** The time strip's tool, in 3D; `null` in the top view, where the Sun tool is the panels' own. */
  sun: ReactNode;
  editable: boolean;
  /** Measure runs: the step's own tools wait, as the things' do. */
  rests: boolean;
  words: StudioCanvasWords;
}) {
  if (!panels.here) return null;
  if (rests) return sun;
  const { picking, moves, rowCount, safety, safetyMoves, sunMoves } = panels;
  return (
    <>
      {editable && rowCount > 0 ? (
        <IconButton
          label={words.panel.pickMany}
          pressed={picking}
          disabled={rowCount < 2 && !picking}
          onClick={picking ? moves.close : moves.openMany}
        >
          <ShellGlyph name="box-select" size="md" />
        </IconButton>
      ) : null}
      {sun ??
        (rowCount > 0 ? (
          <IconButton label={words.panel.sunTool} onClick={sunMoves.openSun}>
            <ShellGlyph name="sun" size="md" />
          </IconButton>
        ) : null)}
      {editable ? (
        <IconButton
          label={words.panel.safety}
          pressed={safety !== null}
          onClick={safetyMoves.openSafety}
        >
          <ShellGlyph name="shield" size="md" />
        </IconButton>
      ) : null}
    </>
  );
}

/** A longer number would hide the tool it stands on. */
const COUNTED_TO = 999;

/**
 * The step's left column (S30, S32): every row in one list, with how many there are, over + that adds
 * panels by hand. On a phone each opens at
 * the foot. A reader sees the list, never +.
 */
export function StudioPanelsColumn({
  panels,
  rests,
  editable,
  words,
  beside,
}: {
  panels: PanelsScreen;
  /** Measure runs: the step's own tools wait. */
  rests: boolean;
  editable: boolean;
  words: StudioCanvasWords;
  /** Each opens beside its tool; on an upright phone it opens at the foot, in the tools' place. */
  beside: boolean;
}) {
  const format = useFormat();
  const { here, list, add, rowCount, moves, addMoves } = panels;
  if (!here || rests) return null;
  return (
    <>
      {rowCount === 0 ? null : (
        <span className="hg-studio-view-opener hg-studio-roofs-button hg-panels-rows-tool">
          <IconButton
            label={words.panel.allRowsCount(rowCount)}
            pressed={list !== null}
            onClick={list === null ? moves.openRows : moves.close}
          >
            <ShellGlyph name="layers" size="md" />
          </IconButton>
          <span className="hg-studio-roofs-count" aria-hidden>
            {rowCount > COUNTED_TO ? `${format.number(COUNTED_TO)}+` : format.number(rowCount)}
          </span>
          {beside ? <StudioPanelsRows {...{ panels, words }} at="beside" footRef={null} /> : null}
        </span>
      )}
      {editable ? (
        <span className="hg-studio-view-opener hg-studio-objects-add">
          <IconButton
            label={words.panel.addPanels}
            pressed={add !== null}
            onClick={add === null ? addMoves.openAdd : moves.close}
          >
            <ShellGlyph name="plus" size="md" />
          </IconButton>
          {beside ? <StudioPanelsAdd {...{ panels, words }} at="beside" footRef={null} /> : null}
        </span>
      ) : null}
    </>
  );
}
