'use client';
import type { LineUpScreen } from '@raylinea/data/react';
import { LINE_UP_COMPARE_STEP, type MeasurementSystem } from '@raylinea/domain';
import { type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { Button, ShellGlyph, Slider, useFormat } from '@raylinea/ui';
import type { Ref } from 'react';
import { NudgeCross } from './NudgeCross';
import { StudioLineUpFrame } from './StudioLineUpFrame';

const PER_CENT = 100;
const TENTHS = 10;
/**
 * Line up the picture (RFC "Line up the true-position picture in 2D", board v7 frames
 * 4, 5, 8–10, 13): the studio's short sheet at the foot — the roof sheet's own, so nothing is new
 * to learn — with the photo's offset and the 10 cm cross, Compare, and Back to automatic, Match a
 * corner and Done. The lines never move; the photo moves under them. On a phone it spans the foot,
 * every control a press tall, Back to automatic beside the line.
 */
export function StudioLineUpSheet({
  lineUp,
  words,
  units,
  phone,
  turnOf,
  footRef,
}: {
  lineUp: LineUpScreen;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  phone: boolean;
  /** The view's turn from north up, in radians: the arrows move the way they point. */
  turnOf: () => number;
  /** The foot the camera measures: the sheet holds it. */
  footRef: Ref<HTMLDivElement> | null;
}) {
  const t = useTranslate();
  const format = useFormat();
  const { sheet, moves, shown, status } = lineUp;
  if (!sheet.open || sheet.match !== null || status === null) return null;
  const length = (metres: number) =>
    format.roofHeight(Math.round(Math.abs(metres) * TENTHS) / TENTHS, units);
  const handMoved = status === 'by_hand';
  return (
    <StudioLineUpFrame
      footRef={footRef}
      phone={phone}
      title={words.lineUpTitle}
      line={words.lineUpLine(lineUp.line)}
      back={
        <Button variant="ghost" size="sm" disabled={!handMoved} onClick={moves.back}>
          {words.siteMapBack}
        </Button>
      }
      close={{ label: words.sheetClose, onPress: moves.close }}
      main={
        <>
          <Button
            variant="secondary"
            size="sm"
            icon={<ShellGlyph name="recentre" size="sm" tone="current" />}
            onClick={moves.match}
          >
            {words.lineUpMatch}
          </Button>
          <Button variant="primary" size="sm" onClick={moves.close}>
            {words.sheetDone}
          </Button>
        </>
      }
    >
      <div className="hg-line-up-row" data-row="offset">
        <span className="hg-line-up-label">{words.lineUpMoved}</span>
        <span className="hg-line-up-offset">
          <span>{words.lineUpNorth(length(shown.north), shown.north >= 0)}</span>
          <span>{words.lineUpEast(length(shown.east), shown.east >= 0)}</span>
        </span>
        <NudgeCross
          name={words.lidarNudge}
          labels={{
            up: words.siteMapUp,
            down: words.siteMapDown,
            left: words.siteMapLeft,
            right: words.siteMapRight,
          }}
          turnOf={turnOf}
          onNudge={moves.nudge}
          showName={false}
        />
      </div>
      <div className="hg-line-up-row" data-row="compare">
        <Slider
          value={Math.round(sheet.compare * PER_CENT)}
          min={0}
          max={PER_CENT}
          step={LINE_UP_COMPARE_STEP * PER_CENT}
          label={words.lineUpCompare}
          format={(value) => words.sitePercent(format.number(value))}
          words={sliderWords(t)}
          onInput={(value) => moves.compare(value / PER_CENT)}
          onCommit={(value) => moves.compare(value / PER_CENT)}
        />
      </div>
    </StudioLineUpFrame>
  );
}
