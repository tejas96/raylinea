'use client';
import {
  type RowInBar,
  type RowMoves,
  type RowNumbersView,
  rowNumberTyped,
} from '@raylinea/data/react';
import type { MeasurementSystem, RowNumberShown } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { IconButton, ShellGlyph, Switch, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { type NumberEntryPick, StudioNumberLine } from './StudioNumberLine';
import { useLineWords } from './StudioPanelsSaid';
import { holdSaid, liesFlat, rowsName } from './StudioRowBar';

const MM_PER_M = 1_000;

/** A row's number as it is read: degrees, metres or feet, and the small gap in millimetres or inches. */
function useNumberText(units: MeasurementSystem) {
  const format = useFormat();
  return (key: RowNumberShown['key']) => (value: number) => {
    if (key === 'tilt') return `${format.number(value)}°`;
    if (key !== 'gap') return format.roofLength(value, units, false);
    return units === 'imperial'
      ? format.fineLength(value, units)
      : format.withUnit(value * MM_PER_M, 'mm', { maximumFractionDigits: 0 });
  };
}

/**
 * Whether a row shades the next or the solar water heater, or stands in the shade of the row before it, at
 * midwinter: in the market's hours, on the shortest day.
 */
function ShadeLine({
  row,
  numbers: { shade, southern, forAll },
  units,
  words,
}: {
  row: RowInBar;
  numbers: RowNumbersView;
  units: MeasurementSystem;
  words: StudioCanvasWords['panel'];
}) {
  const format = useFormat();
  if (shade === null) return null;
  const { from, to } = format.pack.panels.winterHours;
  const hour = (at: number) => format.time(`${String(at).padStart(2, '0')}:00`);
  const many = forAll || row.rows > 1;
  const { rows, heater, beforeNeedsM } = shade;
  const gap = (metres: number) => format.roofLength(metres, units, false);
  const lines = [
    {
      says: rows === 0 && beforeNeedsM === null && !heater,
      line: words.rowsClear(hour(from), hour(to), format.dayMonth(southern ? JUNE : DECEMBER)),
    },
    {
      says: rows > 0 && !heater,
      line: words.rowsShade(Math.max(rows, 1), gap(shade.needsM)),
    },
    {
      // The gap's slider is the one to the row behind, so that row is said first.
      says: rows === 0 && beforeNeedsM !== null && !heater,
      line: words.rowShaded(many, gap(beforeNeedsM ?? 0)),
    },
    { says: heater, line: words.rowShadesHeater(many) },
  ];
  // Each keeps its room, those not said unseen: no number moves under a finger as one turns into another.
  return (
    <span className="hg-row-shades" role="status">
      {lines.map(({ says, line }, i) => (
        <span
          key={line}
          className="hg-row-shade"
          data-clear={i === 0}
          data-says={says}
          aria-hidden={!says}
        >
          {i === 0 ? null : <ShellGlyph name="alert-triangle" size="sm" tone="current" />}
          {line}
        </span>
      ))}
    </span>
  );
}

/**
 * What the row asks for as it stands, said the moment it does: an engineer's sign on a tall frame, bolts
 * where it is too high for its blocks, the wind where it stands up from a roof of sheets or tiles. They
 * stand over the numbers, beside the name: as one comes or goes nothing moves under a finger.
 */
function AsksLines({
  row,
  numbers: { tall, tooHighForBlocks },
  ...said
}: Parameters<typeof ShadeLine>[0]) {
  const wordsOf = useLineWords(said);
  const lines = [
    tall === null ? null : wordsOf({ kind: 'engineer', ...tall }, false),
    tooHighForBlocks ? said.words.rowTooHigh : null,
    row.hold === 'flat_on' && !liesFlat(row) ? wordsOf({ kind: 'sheet' }, false) : null,
  ].filter((line) => line !== null);
  return (
    <span className="hg-row-asks" role="status">
      {lines.map((line) => (
        <span key={line} className="hg-row-shade" data-clear="false">
          <ShellGlyph name="alert-triangle" size="sm" tone="current" />
          {line}
        </span>
      ))}
    </span>
  );
}

/** The shortest day of each half of the world; the year is never shown. */
const DECEMBER = '2026-12-21';
const JUNE = '2026-06-21';

/**
 * Tilt and gaps: the row in hand's numbers on their sliders. The model moves with
 * each; *Use for all rows* gives every row the same.
 */
export function StudioRowNumbers({
  row,
  numbers,
  moves,
  units,
  entry,
  words,
  footRef,
}: {
  row: RowInBar;
  numbers: RowNumbersView;
  moves: RowMoves;
  units: MeasurementSystem;
  entry: NumberEntryPick;
  words: StudioCanvasWords;
  footRef: Ref<HTMLElement> | null;
}) {
  const textOf = useNumberText(units);
  const { panel } = words;
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-panels-card"
      data-part="numbers"
      aria-label={panel.rowNumbers}
    >
      <div className="hg-panels-head">
        <span className="hg-panels-names">
          <span className="hg-panels-title">{rowsName(row, panel)}</span>
          <span className="hg-panels-line">{panel.rowNumbersHeld(holdSaid(row))}</span>
        </span>
        <AsksLines {...{ row, numbers, units }} words={panel} />
        <IconButton label={words.closeCard} variant="ghost" onClick={() => moves.setMode('row')}>
          <ShellGlyph name="close" size="md" />
        </IconButton>
      </div>
      {/* Another row's numbers are new: no typing in hand goes with the one before. */}
      <div key={row.id} className="hg-row-numbers">
        {numbers.numbers.map((number) => (
          <StudioNumberLine
            key={number.key}
            name={panel.rowNumber(number.key, numbers.sloped)}
            text={textOf(number.key)}
            slide={number}
            typed={rowNumberTyped(number, units)}
            entry={entry}
            words={words}
            onSlide={(value) => moves.slideNumber(number.key, value)}
            onKeep={moves.keepNumber}
            onSet={(value) => moves.setNumber(number.key, value)}
          />
        ))}
      </div>
      <div className="hg-row-numbers-foot">
        <Switch checked={numbers.forAll} label={panel.rowForAll} onChange={moves.useForAll} />
        <ShadeLine {...{ row, numbers, units }} words={panel} />
      </div>
    </section>
  );
}
