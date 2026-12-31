'use client';
import type { SteadyStudio } from '@raylinea/data/react';
import { COMPARE_STEP, LINE_UP_LIFT_MAX_M, LINE_UP_STEP_M } from '@raylinea/domain';
import { type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import { IconButton, ShellGlyph, Slider, useFormat } from '@raylinea/ui';
import { type Ref, useEffect, useRef } from 'react';

const PER_CENT = 100;
/** A lift this near zero reads as no lift: no sign. */
const NO_LIFT_M = LINE_UP_STEP_M / 2;

interface RowsFacts {
  readonly studio: SteadyStudio;
  readonly words: StudioCanvasWords;
}

/** The rows are shown: LiDAR on in 3D, the scan in. */
const rowsShown = (studio: SteadyStudio) =>
  studio.lidar.view.on && studio.view !== 'top' && studio.lidar.scan === 'in';

/**
 * The rows' button (the LiDAR board, frame 8): on a phone, the sliders tool in LiDAR's column opens
 * Compare and Scan height at the foot. A wide screen shows the rows always, so it has none. It also
 * tells the view the screen's width (L26: the rows follow the width, as the card did).
 */
export function LidarRowsButton({
  studio,
  words,
  phone,
}: RowsFacts & {
  /** A phone-width screen: the rows stand at the foot; the width can change while LiDAR is on. */
  readonly phone: boolean;
}) {
  const { lidar } = studio;
  const { rowsPlace } = lidar.moves;
  useEffect(() => rowsPlace(phone), [phone, rowsPlace]);
  if (!rowsShown(studio) || !lidar.view.rowsAtFoot) return null;
  const { rows } = lidar.view;
  return (
    <IconButton label={words.lidarRows} pressed={rows} onClick={() => lidar.moves.rows(!rows)}>
      <ShellGlyph name="sliders" size="md" />
    </IconButton>
  );
}

/**
 * Compare (C2, the LiDAR board, frames 10–12): the share of the view that shows the drawn roofs, 100
 * (drawn) as LiDAR opens, 0 the scan alone. This slider is the line's keyboard and screen-reader
 * control; the grip on the line is the pointer's.
 */
function CompareRow({ studio, words }: RowsFacts) {
  const t = useTranslate();
  const format = useFormat();
  const { lidar } = studio;
  return (
    <div className="hg-studio-glass hg-lidar-row" data-row="compare">
      <Slider
        value={Math.round(lidar.view.compare * PER_CENT)}
        min={0}
        max={PER_CENT}
        step={COMPARE_STEP * PER_CENT}
        steppers={false}
        label={words.lidarCompare}
        format={(value) =>
          value <= 0
            ? words.lidarCompareScan
            : value >= PER_CENT
              ? words.lidarCompareDrawn
              : words.sitePercent(format.number(value))
        }
        words={sliderWords(t)}
        onInput={(value) => lidar.moves.compare(value / PER_CENT)}
        onCommit={(value) => lidar.moves.compare(value / PER_CENT)}
      />
    </div>
  );
}

/**
 * Scan height (R6, C4): the whole scan up or down, 10 cm steps, up to 3 m each way, in the design's
 * length unit with its sign; the system's own lift is the tick on the rail. Only once it is changed,
 * its way back (the studio's `recentre` mark, L18) and one line of what changes with it (D5). On a
 * wide screen the row has no − and +: the arrow keys step it (the owner's pick 2 A).
 */
function ScanHeightRow({ studio, words, phone }: RowsFacts & { readonly phone: boolean }) {
  const t = useTranslate();
  const format = useFormat();
  const { lidar, site } = studio;
  const own = site.automatic?.lift ?? 0;
  const lift = lidar.lineUp.lift;
  const changed = Math.abs(lift - own) >= NO_LIFT_M;
  const row = useRef<HTMLDivElement>(null);
  const signed = (metres: number) => {
    const sign = metres >= NO_LIFT_M ? '+' : metres <= -NO_LIFT_M ? '−' : '';
    return `${sign}${format.roofHeight(Math.abs(metres), studio.units)}`;
  };
  return (
    <>
      <div ref={row} className="hg-studio-glass hg-lidar-row" data-row="lift">
        <Slider
          value={lift}
          min={-LINE_UP_LIFT_MAX_M}
          max={LINE_UP_LIFT_MAX_M}
          step={LINE_UP_STEP_M}
          mark={own}
          steppers={phone}
          label={words.lidarScanHeight}
          format={signed}
          words={sliderWords(t)}
          onInput={(metres) => lidar.moves.liftMap(metres, false)}
          onCommit={(metres) => lidar.moves.liftMap(metres, true)}
        />
        {changed ? (
          <span className="hg-lidar-row-back">
            <IconButton
              label={words.siteMapBack}
              variant="ghost"
              onClick={() => {
                lidar.moves.liftMap(own, true);
                // The way back goes with its press: the focus goes to the slider it set.
                requestAnimationFrame(() => row.current?.querySelector('input')?.focus());
              }}
            >
              <ShellGlyph name="recentre" size="sm" />
            </IconButton>
          </span>
        ) : null}
      </div>
      {changed ? <p className="hg-lidar-row-note">{words.lidarScanHeightNote}</p> : null}
    </>
  );
}

/**
 * LiDAR's two numbers (the LiDAR board, frames 8 and 9; C6, L10): Compare and Scan height, each one
 * thin row — word, slider, value — with no card, no title and no fold. On a wide screen under the
 * compass; on a phone they hold the foot alone, opened by the sliders tool, with × above them in a
 * row of its own at the end, so each slider has the whole width. A reader has Compare alone, and so
 * does the Objects step.
 */
export function StudioLidarRows({
  studio,
  words,
  atFoot,
  footRef,
}: RowsFacts & {
  /** On a phone: the rows hold the foot. */
  readonly atFoot: boolean;
  readonly footRef: Ref<HTMLDivElement> | null;
}) {
  const { lidar } = studio;
  const { view, moves } = lidar;
  if (!rowsShown(studio) || view.rowsAtFoot !== atFoot || (atFoot && !view.rows)) return null;
  return (
    <div ref={footRef} className="hg-lidar-rows-holder" data-foot={atFoot}>
      <section className="hg-lidar-rows" aria-label={words.lidarRows}>
        {atFoot ? (
          <span className="hg-lidar-rows-close">
            <IconButton
              label={words.lidarRowsClose}
              onClick={() => {
                moves.rows(false);
                // The rows leave: the focus goes back to the tool that opened them.
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLElement>(
                      `.hg-studio-tools [aria-label="${words.lidarRows}"]`,
                    )
                    ?.focus(),
                );
              }}
            >
              <ShellGlyph name="close" size="sm" />
            </IconButton>
          </span>
        ) : null}
        <CompareRow studio={studio} words={words} />
        {/* Scan height moves the roofs' heights: a roof edit, the Roof step's alone (owner 2026-12-11). */}
        {lidar.canEdit && studio.step === 'roof' ? (
          <ScanHeightRow studio={studio} words={words} phone={atFoot} />
        ) : null}
      </section>
    </div>
  );
}
