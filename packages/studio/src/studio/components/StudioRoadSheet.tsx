'use client';
import type { RoadScreen } from '@raylinea/data/react';
import type { MeasurementSystem } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, useFormat } from '@raylinea/ui';
import type { KeyboardEvent, Ref } from 'react';
import type { LiveLook } from '../hooks/use-street-viewer';
import { NudgeCross } from './NudgeCross';
import { StudioLineUpFrame } from './StudioLineUpFrame';

const TENTHS = 10;
/** Shift makes an arrow key's step ten times as long: a metre. */
const LONG_STEPS = 10;
/** Each arrow key's way on the photo: to the right, and up. */
const KEY_WAY: Readonly<Record<string, readonly [number, number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

/** The arrow keys of the road view's line-up: on its sheet and on a grip of the roof's edge. */
export function roadLineUpKeys(road: Pick<RoadScreen, 'moves'>, look: LiveLook) {
  return (event: KeyboardEvent<HTMLElement>) => {
    const way = KEY_WAY[event.key];
    const now = look.get();
    if (way === undefined || now === null) return;
    event.preventDefault();
    road.moves.key(way[0], way[1], now.headingDeg, event.shiftKey ? LONG_STEPS : 1);
  };
}

/**
 * The road view's line-up sheet (part i; board frame 8): the picture's line-up sheet
 * with the rows the street photo needs — how far the design is moved, the 10 cm cross, Back to
 * automatic and Done. The person drags the roof's edge on the photo; the arrows finish it: left and
 * right move the design across the photo, up and down lift it.
 */
export function StudioRoadSheet({
  road,
  look,
  words,
  units,
  phone,
  footRef,
}: {
  /** The foot the camera measures: the sheet holds it. */
  footRef: Ref<HTMLDivElement> | null;
  road: Pick<RoadScreen, 'moves' | 'movedM' | 'linedUp'>;
  look: LiveLook;
  words: StudioCanvasWords;
  units: MeasurementSystem;
  phone: boolean;
}) {
  const format = useFormat();
  const { moves } = road;
  return (
    <StudioLineUpFrame
      footRef={footRef}
      phone={phone}
      className="hg-road-sheet"
      title={words.roadLineUp}
      line={words.roadSheetLine}
      back={
        <Button variant="ghost" size="sm" disabled={!road.linedUp} onClick={moves.reset}>
          {words.siteMapBack}
        </Button>
      }
      close={{ label: words.sheetClose, onPress: moves.done }}
      main={
        <Button variant="primary" size="sm" onClick={moves.done}>
          {words.sheetDone}
        </Button>
      }
      onKeyDown={roadLineUpKeys(road, look)}
    >
      <div className="hg-line-up-row" data-row="offset">
        <span className="hg-line-up-label">{words.lineUpMoved}</span>
        <span className="hg-line-up-offset">
          <span>{format.roofHeight(Math.round(road.movedM * TENTHS) / TENTHS, units)}</span>
        </span>
        <NudgeCross
          name={words.lidarNudge}
          labels={words.roadNudge}
          turnOf={() => 0}
          onNudge={(right, up) => moves.nudge(right, up, look.get()?.headingDeg ?? 0)}
          showName={false}
        />
      </div>
    </StudioLineUpFrame>
  );
}
