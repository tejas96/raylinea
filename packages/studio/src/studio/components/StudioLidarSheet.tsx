'use client';
import type { LidarSheet, SteadyStudio, StudioScreen } from '@raylinea/data/react';
import type { SunFigure } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { Button, type FocusAfter, landFocusOn, ShellGlyph, useFormat } from '@raylinea/ui';
import { type Ref, useId, useMemo, useRef } from 'react';
import { usePressedKept } from '../hooks/use-pressed-kept';
import { NudgeCross } from './NudgeCross';
import { LidarFootMessage } from './StudioLidarFootMessage';
import { useSunWords } from './StudioLidarKey';
import { StudioMapHeightFar } from './StudioMapHeightFar';
import { StudioPanelHead } from './StudioPanelHead';
import { HeightRow } from './StudioSheetHeight';

const TENTHS = 10;

type Lidar = SteadyStudio['lidar'];

/** A reader's facts of one roof: its height, the scan's under it, its sunlight while it shows. */
function ReaderFacts({ shown, words, units }: RowFacts) {
  const format = useFormat();
  const heightOf = (metres: number) => format.roofHeight(metres, units);
  return (
    <dl className="hg-lidar-facts">
      <dt>{words.lidarCardHeight}</dt>
      <dd>{heightOf(shown.heightM)}</dd>
      <dt>{words.lidarCardScan}</dt>
      <dd>{shown.scanM === null ? words.lidarCardNoRoof : heightOf(shown.scanM)}</dd>
      {shown.sun === null ? null : <SunFact sun={shown.sun} words={words} />}
    </dl>
  );
}

/**
 * A roof's sun while Sunlight shows (S2.6, rule S3), as its sheet is handed it: said to be before
 * system losses, so it never reads as the proposal's energy.
 */
function SunFact({ sun, words }: { readonly sun: SunFigure; readonly words: StudioCanvasWords }) {
  const said = useSunWords(words);
  return (
    <>
      <dt>{words.lidarSunBeforeLosses}</dt>
      <dd>{said.withShare(sun)}</dd>
    </>
  );
}

interface RowFacts {
  readonly lidar: Lidar;
  readonly shown: LidarSheet;
  readonly words: StudioCanvasWords;
  readonly units: StudioScreen['units'];
}

/**
 * Row 1: the roof sheet's own height row, its way back "Back to automatic" (M9) — place and height
 * go back to the system at once; a sloped roof says its height stays as drawn, and the scan's low
 * and high.
 */
function HeightPart({
  studio,
  steady,
  after,
  ...row
}: RowFacts & {
  readonly studio: StudioScreen;
  readonly steady: SteadyStudio;
  /** The sheet's heading, where focus lands when "Back to automatic" goes with its press. */
  readonly after: FocusAfter;
}) {
  const format = useFormat();
  const { lidar, shown, words, units } = row;
  const facts = useMemo(() => ({ studio: steady, units, words }), [steady, units, words]);
  const { sheetRows: rows, roofSheet } = studio;
  const back = {
    shown: shown.mine,
    label: words.siteMapBack,
    onPress: () => {
      // The way back goes with its press: focus is put on the heading first, so it is never lost
      // and stays in the sheet (as the map-height line's "Use" does).
      after.current?.focus();
      lidar.moves.backToAutomatic();
      landFocusOn(after);
    },
  };
  if (rows !== null && roofSheet !== null && shown.flat) {
    return (
      <HeightRow
        facts={facts}
        rows={rows}
        sheet={roofSheet}
        entry={studio.heightEntry}
        reset={back}
      />
    );
  }
  const heightOf = (metres: number) => format.roofHeight(metres, units);
  return (
    <>
      <p className="hg-lidar-stack">
        <span>{words.lidarSloped}</span>
        <span>
          {shown.range === null
            ? words.lidarNoScanRoof
            : words.lidarScanRange(heightOf(shown.range.lowM), heightOf(shown.range.highM))}
        </span>
      </p>
      {back.shown ? (
        <span className="hg-sheet-reset">
          <Button variant="ghost" size="md" onClick={back.onPress}>
            {back.label}
          </Button>
        </span>
      ) : null}
    </>
  );
}

/** One status line when needed; a roof the system could not place carries the warning mark. */
function StatusLine({ shown, words, units }: Omit<RowFacts, 'lidar'>) {
  const format = useFormat();
  if (shown.status === null) return null;
  const heightOf = (metres: number) => format.roofHeight(metres, units);
  // A distance is said to the 10 cm, as the arrows step.
  const distance = (metres: number) => heightOf(Math.round(metres * TENTHS) / TENTHS);
  const warn = shown.status.kind !== 'off';
  return (
    <p className="hg-lidar-status" data-warn={warn} role="status">
      {warn ? <ShellGlyph name="alert-triangle" size="sm" tone="current" /> : null}
      {words.lidarStatus(shown.status, distance, heightOf)}
    </p>
  );
}

/**
 * A roof's sheet in LiDAR (LiDAR made simple): the studio's own roof sheet, opened by
 * a tap on a roof, drawn small at the foot. Row 1 is the roof sheet's own height row; row 2 moves
 * the roof, or its whole building, 10 cm. One status line when needed. A reader gets the facts only.
 */
export function StudioLidarSheet({
  footRef,
  studio,
  steady,
  words,
  map,
  turnOf,
}: {
  footRef: Ref<HTMLDivElement> | null;
  studio: StudioScreen;
  steady: SteadyStudio;
  words: StudioCanvasWords;
  /** The map, where focus goes when the sheet closes. */
  map: FocusAfter;
  /** The view's turn from north up, in radians: an arrow's way on the ground. */
  turnOf: () => number;
}) {
  const title = useId();
  const head = useRef<HTMLDivElement>(null);
  // At its full height the body scrolls: a row coming in above never moves the control in hand.
  const body = usePressedKept();
  const { lidar } = steady;
  const shown = lidar.sheet;
  if (shown === null) return null;
  const row = { lidar, shown, words, units: studio.units };
  // The height map far from this roof as it stands (D3) is said first, with the way to take it.
  const far = studio.sunShadeFar?.roof === shown.index ? studio.sunShadeFar : null;
  const close = () => {
    studio.moves.closeRoof();
    landFocusOn(map);
  };
  return (
    <div ref={footRef} className="hg-lidar-sheet">
      <LidarFootMessage studio={steady} words={words} />
      <section
        className="hg-studio-glass hg-studio-view-panel hg-lidar-move"
        aria-labelledby={title}
      >
        <div ref={head} className="hg-lidar-move-head hg-focus-target" tabIndex={-1}>
          <StudioPanelHead
            id={title}
            title={words.lidarRoofName(shown.name)}
            closeLabel={words.sheetClose}
            onClose={close}
          />
        </div>
        {/* Each roof's rows start at their top: a scroll never goes with the sheet to another roof. */}
        <div key={shown.index} ref={body} className="hg-lidar-move-body hg-lidar-part">
          {far === null ? (
            <StatusLine shown={shown} words={words} units={studio.units} />
          ) : (
            <StudioMapHeightFar studio={studio} far={far} words={words} after={head} />
          )}
          {lidar.canEdit ? (
            <>
              {/* With Sunlight on the roof's sun is what was asked: first, never under the fold (D2). */}
              {shown.sun === null ? null : (
                <dl className="hg-lidar-facts">
                  <SunFact sun={shown.sun} words={words} />
                </dl>
              )}
              <HeightPart {...row} studio={studio} steady={steady} after={head} />
              <NudgeCross
                name={words.lidarMoveName(shown.moves)}
                labels={words.lidarMoveArrows(shown.moves)}
                turnOf={turnOf}
                onNudge={lidar.moves.arrow}
              />
            </>
          ) : (
            <ReaderFacts {...row} />
          )}
        </div>
      </section>
    </div>
  );
}
