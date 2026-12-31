'use client';
import { type StudioScreen, sunChartAxisOf } from '@raylinea/data/react';
import type { CalendarDay, SkylineAngles, SunChart, SunChartDay, SunShade } from '@raylinea/domain';
import type { StudioCanvasWords } from '@raylinea/i18n';
import {
  Button,
  IconButton,
  landFocusOn,
  ShellGlyph,
  useDesktopShell,
  useFormat,
} from '@raylinea/ui';
import { type Ref, useEffect, useRef, useState } from 'react';
import { useFocusBack } from '../hooks/use-focus-back';
import { usePauseWhenHidden } from '../hooks/use-pause-hidden';
import { StudioMapHeightFar } from './StudioMapHeightFar';
import { StudioTimeStrip } from './StudioTimeStrip';

/** The chart's frame, in its own units: the width and height, and the room for the axes. */
const WIDE = 520;
const HIGH = 220;
const LEFT = 30;
const RIGHT = 10;
const TOP = 10;
const FOOT = 24;
const TURN = 360;
const UP = 90;
/**
 * The chart's angle lines, every 15° up to the zenith; its compass all round from the point no
 * day's sun passes (`sunChartAxisOf`), so every day is one arc.
 */
const ANGLE_STEP = 15;
const ANGLES = Array.from({ length: UP / ANGLE_STEP - 1 }, (_, i) => (i + 1) * ANGLE_STEP);
/** The compass's four points round the chart, and the start again at its end. */
const POINTS_ROUND = 4;
const QUARTER = TURN / POINTS_ROUND;
/** A jump this wide between two points of a day's line is its wrap past the start: the line breaks. */
const WRAP_DEG = 15;
const LABEL_GAP = 6;
const LABEL_DROP = 4;
const HOUR_DOT = 2.6;

/** Across the chart: degrees round from its start, 0 to 360. */
const xRound = (round: number) => LEFT + (round / TURN) * (WIDE - LEFT - RIGHT);
const y = (elevation: number) => HIGH - FOOT - (Math.max(0, elevation) / UP) * (HIGH - TOP - FOOT);
const atRound = (round: number, elevation: number) =>
  `${xRound(round).toFixed(1)},${y(elevation).toFixed(1)}`;

/** Where an azimuth lies round the chart from its start, in degrees. */
type Round = (azimuth: number) => number;

/** The skyline's angles round the chart from its start, the start's angle again at its end. */
function skylineRound(skyline: SkylineAngles, round: Round) {
  const points = skyline.elevationsDeg
    .map((angle, i) => ({ round: round(i * skyline.stepDeg), angle }))
    .sort((a, b) => a.round - b.round);
  const first = points[0]?.angle ?? 0;
  return [...points, { round: TURN, angle: first }];
}

/** A skyline as the outline of what it hides, closed to the horizon. */
function skyPath(skyline: SkylineAngles, round: Round): string {
  const points = skylineRound(skyline, round).map((p) => `L${atRound(p.round, p.angle)}`);
  return `M${atRound(0, 0)} ${points.join(' ')} L${atRound(TURN, 0)} Z`;
}

const farPath = (skyline: SkylineAngles, round: Round) =>
  skylineRound(skyline, round)
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${atRound(p.round, p.angle)}`)
    .join(' ');

/** A day's sun as one line, broken only where it would wrap past the chart's start. */
function dayPath(curve: SunChart['days'][number]['curve'], round: Round): string {
  return curve
    .map((point, i) => {
      const before = curve[i - 1];
      const here = round(point.azimuthDegrees);
      const jump = before === undefined || Math.abs(here - round(before.azimuthDegrees)) > WRAP_DEG;
      return `${jump ? 'M' : 'L'}${atRound(here, point.elevationDegrees)}`;
    })
    .join(' ');
}

/**
 * The sun chart: the skyline the roof sees from its middle, in
 * grey, the far hills dashed, three days' sun over it with their hours, today's sun as a ring, and
 * each day's shade in clock words below. It is a sheet the time strip's shade line opens: at the
 * side on a wide screen, alone at the foot in the strip's place on a phone.
 */
export function StudioSunChart({
  studio,
  words,
  phone,
  footRef,
}: {
  studio: StudioScreen;
  words: StudioCanvasWords;
  phone: boolean;
  footRef: Ref<HTMLElement> | null;
}) {
  const format = useFormat();
  const months = format.monthNames('short');
  const heading = useRef<HTMLSpanElement>(null);
  // On a phone the chart takes the strip's place, the pressed shade line with it: the focus lands
  // on the chart's heading.
  useEffect(() => {
    if (phone) landFocusOn(heading);
  }, [phone]);
  const roof = studio.sunChartRoof;
  const chart = studio.site.sunChartOf(roof);
  const name = studio.topMarks[roof]?.name;
  const sun = studio.sunBar.view?.sun ?? null;
  const shown = (day: SunChartDay) => `var(--scene-day-${day})`;
  const axis = sunChartAxisOf(chart);
  // Each day's shade over the whole roof, as the time strip's line reads it: the picture alone is
  // seen from the roof's middle.
  const timesOf = (stretches: readonly SunShade[]) =>
    stretches.map((stretch) => `${format.time(stretch.from.hhmm)}–${format.time(stretch.to.hhmm)}`);
  const shadeOn = (on: CalendarDay) => {
    const shade = studio.site.sunShadeOf(roof, on);
    return shade === null
      ? words.sunChartWait('none')
      : words.sunShadeIn(timesOf(shade.part), timesOf(shade.whole));
  };
  const x = (azimuth: number) => xRound(axis.round(azimuth));
  const ticks = axis.points.map((point, i) => ({ point, round: i * QUARTER }));
  return (
    <section
      ref={footRef}
      className="hg-studio-glass hg-roof-sheet hg-sun-chart"
      data-room={phone ? 'phone' : 'desktop'}
      aria-label={words.sunChartTitle}
    >
      <div className="hg-roof-sheet-head">
        <span className="hg-roof-sheet-names">
          <span ref={heading} className="hg-roof-sheet-title hg-focus-target" tabIndex={-1}>
            {words.sunChartTitle}
          </span>
          {name === undefined ? null : (
            <span className="hg-roof-sheet-line">{words.sunChartFrom(words.sheetRoof(name))}</span>
          )}
        </span>
        <span className="hg-roof-sheet-close">
          <IconButton
            label={words.sunChartClose}
            variant="ghost"
            onClick={() => studio.moves.showSunChart(false)}
          >
            <ShellGlyph name="close" size="md" />
          </IconButton>
        </span>
      </div>
      {studio.sunShadeFar === null ? null : (
        <StudioMapHeightFar
          studio={studio}
          far={studio.sunShadeFar}
          words={words}
          after={heading}
        />
      )}
      {chart === null ? (
        <ChartWait studio={studio} words={words} />
      ) : (
        <>
          <svg
            viewBox={`0 0 ${WIDE} ${HIGH}`}
            className="hg-sun-chart-svg"
            role="img"
            aria-label={words.sunChartPicture}
          >
            {ANGLES.map((angle) => (
              <g key={angle}>
                <line
                  x1={LEFT}
                  x2={WIDE - RIGHT}
                  y1={y(angle)}
                  y2={y(angle)}
                  className="hg-sun-chart-grid"
                />
                <text
                  x={LEFT - LABEL_GAP}
                  y={y(angle) + LABEL_DROP}
                  className="hg-sun-chart-axis"
                  textAnchor="end"
                >
                  {`${angle}°`}
                </text>
              </g>
            ))}
            {ticks.map(({ point, round }) => (
              <text
                key={round}
                x={xRound(round)}
                y={HIGH - LABEL_GAP}
                className="hg-sun-chart-axis"
                textAnchor="middle"
              >
                {words.sunPoint(point)}
              </text>
            ))}
            <path d={skyPath(chart.skyline, axis.round)} className="hg-sun-chart-sky" />
            {chart.far === null ? null : (
              <path d={farPath(chart.far, axis.round)} className="hg-sun-chart-far" />
            )}
            {chart.days.map((day) => (
              <g key={day.key} stroke={shown(day.key)} fill={shown(day.key)}>
                <path d={dayPath(day.curve, axis.round)} fill="none" className="hg-sun-chart-day" />
                {day.curve
                  .filter((point) => point.onHour)
                  .map((point) => (
                    <circle
                      key={point.azimuthDegrees}
                      cx={x(point.azimuthDegrees)}
                      cy={y(point.elevationDegrees)}
                      r={HOUR_DOT}
                      stroke="none"
                    />
                  ))}
              </g>
            ))}
            {sun === null ? null : (
              <circle
                cx={x(sun.azimuthDegrees)}
                cy={y(sun.elevationDegrees)}
                className="hg-sun-chart-now"
              />
            )}
          </svg>
          <ul className="hg-sun-chart-days">
            {chart.days.map((day) => (
              <li key={day.key}>
                <i className="hg-sun-chart-key" data-day={day.key} aria-hidden="true" />
                <b>{words.sunDate(day.on.day, months[day.on.month - 1] ?? '')}</b>
                <span>{shadeOn(day.on)}</span>
              </li>
            ))}
          </ul>
          {chart.far === null ? null : (
            <p className="hg-sun-chart-credit">{words.sunPvgisCredit}</p>
          )}
        </>
      )}
    </section>
  );
}

/**
 * The chart before it can be drawn, never an empty card: the site's data on its way, the data
 * that did not come with Try again, or no height data for this roof.
 */
function ChartWait({
  studio,
  words,
}: Pick<Parameters<typeof StudioSunChart>[0], 'studio' | 'words'>) {
  const { read } = studio.site;
  const why = read.kind === 'loading' ? 'loading' : read.kind === 'failed' ? 'failed' : 'none';
  return (
    <p className="hg-roof-sheet-line" role={why === 'failed' ? 'alert' : 'status'}>
      {words.sunChartWait(why)}
      {why === 'failed' ? (
        <Button variant="primary" size="sm" onClick={studio.site.retry}>
          {words.tryAgain}
        </Button>
      ) : null}
    </p>
  );
}

/** The sun path button on the day chips' row, which opened the chart: the focus goes back to it. */
const chartButton = () => document.querySelector<HTMLElement>('button.hg-time-chart');

/**
 * The sun at the foot: the time strip, and the chart while open. Where the tools stand beside it
 * the strip stays under the chart, its handle moving the chart's dot; on a phone the foot holds one
 * thing at a time (the owner's rule), so while the chart is open the strip steps aside and comes
 * back as it closes — upright, where the chart takes the foot, and sideways too, where the two
 * would else meet.
 */
export function StudioSunFoot(props: Parameters<typeof StudioSunChart>[0]) {
  usePauseWhenHidden(props.studio.sunBar.playing, props.studio.moves.pauseSun);
  const { chart } = props.studio.sunBar;
  // The chart closed while it held the focus: the focus goes back to the button that opened it.
  useFocusBack(chart, chartButton);
  // A phone either way up: its foot is too small for the strip and the chart together.
  const onPhone = useDesktopShell() === false;
  const alone = props.phone && chart;
  // The shade times are on demand: shown from the strip's info button, they stay until it hides
  // them, also while a phone's strip steps aside for the chart.
  const [info, setInfo] = useState(false);
  return (
    <>
      {chart && onPhone ? null : (
        <StudioTimeStrip
          studio={props.studio}
          words={props.words}
          alone={props.phone}
          info={info}
          onInfo={setInfo}
          footRef={props.footRef}
        />
      )}
      {/* After the strip, so the keyboard goes from the button that opened it into the chart. */}
      {chart ? <StudioSunChart {...props} footRef={alone ? props.footRef : null} /> : null}
    </>
  );
}
