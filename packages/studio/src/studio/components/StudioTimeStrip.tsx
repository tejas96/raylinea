'use client';
import type { TranslatedText } from '@raylinea/contracts';
import type { StudioScreen } from '@raylinea/data/react';
import type {
  RoofName,
  RoofShadeDrawn,
  SunBarView,
  SunDayLine,
  SunShadeShown,
} from '@raylinea/domain';
import { calendarWords, type StudioCanvasWords, sliderWords } from '@raylinea/i18n';
import { useTranslate } from '@raylinea/i18n/react';
import {
  Calendar,
  IconButton,
  Pressable,
  ShellGlyph,
  Slider,
  useFormat,
  useReducedMotion,
} from '@raylinea/ui';
import { memo, type Ref, useRef } from 'react';
import { useFocusBack } from '../hooks/use-focus-back';
import { usePressAway } from '../hooks/use-press-away';
import { ShadeLine, ShadeTip } from './StudioShadeTip';
import { ShadeOnLine, TwilightOnLine } from './StudioTimeLineMarks';

type Moves = StudioScreen['moves'];
const NO_SHADE: RoofShadeDrawn = { part: [], whole: [], partOnly: [] };

/**
 * Row 1: the four days, always in view, and the date of the day picked — a chip that opens the
 * calendar, for a date of the person's own (board frame 6); at its end, two small buttons for a
 * roof's shade: the sun path, and its shade times, shown only on demand. It stays as it is through
 * a slide and a play: only a new day or a press draws it again.
 */
const Days = memo(function Days({
  chips,
  day,
  date,
  calendar,
  shade,
  chart,
  info,
  doubt,
  onInfo,
  words,
  moves,
}: Pick<SunBarView, 'chips' | 'day' | 'date'> & {
  calendar: boolean;
  /** A roof's shade can be read this day: the two shade buttons stand at the row's end. */
  shade: boolean;
  chart: boolean;
  info: boolean;
  /**
   * Why the shade is in doubt (D3), or `null`: the info button carries a warning mark until its
   * times are seen, and speaks the reason after its name.
   */
  doubt: TranslatedText | null;
  onInfo: (open: boolean) => void;
  words: StudioCanvasWords;
  moves: Moves;
}) {
  const format = useFormat();
  const months = format.monthNames('short');
  const dateOf = (on: SunBarView['date']) => words.sunDate(on.day, months[on.month - 1] ?? '');
  return (
    <div className="hg-time-days">
      <span className="hg-time-chips" role="radiogroup" aria-label={words.sunDays}>
        {chips.map((chip) => (
          <Pressable
            key={chip.key}
            className="hg-time-chip"
            accessibilityRole="radio"
            accessibilityState={{ checked: chip.key === day }}
            onPress={() => moves.pickSunDay(chip.key)}
          >
            {words.sunDay(chip.key, dateOf(chip.on))}
          </Pressable>
        ))}
      </span>
      <Pressable
        className="hg-time-chip hg-time-date"
        accessibilityRole="button"
        accessibilityLabel={words.sunPickDate(dateOf(date))}
        accessibilityState={{ selected: day === 'date', expanded: calendar }}
        onPress={() => moves.showSunCalendar(!calendar)}
      >
        <ShellGlyph name="calendar" size="sm" tone="current" />
        {dateOf(date)}
      </Pressable>
      {shade ? (
        <span className="hg-time-tools">
          <Pressable
            className="hg-time-chip hg-time-icon hg-time-chart"
            accessibilityRole="button"
            accessibilityLabel={words.sunChartTitle}
            accessibilityState={{ expanded: chart }}
            onPress={() => moves.showSunChart(!chart)}
          >
            <ShellGlyph name="bar-chart" size="sm" tone="current" />
          </Pressable>
          <Pressable
            className="hg-time-chip hg-time-icon hg-time-info"
            accessibilityRole="button"
            accessibilityState={{ expanded: info }}
            onPress={() => onInfo(!info)}
          >
            <ShellGlyph name="info" size="sm" tone="current" />
            <span className="hg-spoken-only">{words.sunShadeTimes}</span>
            {doubt === null ? null : (
              <>
                {info ? null : (
                  <span className="hg-time-doubt">
                    <ShellGlyph name="alert-triangle" size="xs" tone="current" />
                  </span>
                )}
                <span className="hg-spoken-only">{doubt}</span>
              </>
            )}
          </Pressable>
        </span>
      ) : null}
    </div>
  );
});

const dateChip = () => document.querySelector<HTMLElement>('button.hg-time-date');
const infoButton = () => document.querySelector<HTMLElement>('button.hg-time-info');

/**
 * The app's own calendar over the strip (board frame 6): a tap on a date picks it and closes the
 * calendar; a press outside it, Esc and the phone's back put it away. A press on the scene only
 * puts it away: no roof opens, no day's path is picked and the view stays; a press on another
 * control also does that control's work. The focus then goes back to the date chip that opened it.
 */
function DateCalendar({ open, date, moves }: { open: boolean; date: string; moves: Moves }) {
  const t = useTranslate();
  const box = useRef<HTMLDivElement>(null);
  usePressAway(box, open, () => moves.showSunCalendar(false), '.hg-time-date', '.hg-studio-scene');
  useFocusBack(open, dateChip);
  if (!open) return null;
  return (
    <div ref={box} className="hg-studio-glass hg-time-calendar">
      <Calendar
        words={calendarWords(t)}
        value={date}
        density="functional"
        onChange={(value) => {
          if (typeof value === 'string') moves.pickSunDate(value);
        }}
      />
    </div>
  );
}

/**
 * Row 2: Play, the day as one line from first light to last light with the sun as its handle,
 * sunrise and sunset marked on it, and the time in a fixed place. Where there is room the line's two
 * ends read first and last light; on a phone they are spoken, and the handle reads them at its ends.
 */
function DayLine({
  line,
  dark,
  down,
  shade,
  wide,
  playing,
  words,
  moves,
}: {
  line: SunDayLine;
  /** A polar night's twilight: the sun stays down all along the line. */
  dark: boolean;
  /** The sun is under the horizon at the handle: in the dawn, the dusk or a polar night. */
  down: boolean;
  /** When the roof is in shade that day; none while it is not known: the line is all bright. */
  shade: RoofShadeDrawn;
  wide: boolean;
  playing: boolean;
  words: StudioCanvasWords;
  moves: Moves;
}) {
  const t = useTranslate();
  const format = useFormat();
  const still = useReducedMotion();
  const first = words.sunFirstLight(format.time(line.first.hhmm));
  const last = words.sunLastLight(format.time(line.last.hhmm));
  const now = format.time(line.at.hhmm);
  // At its two ends the handle reads first and last light, which a phone has no room to show.
  const spoken = line.minutes <= 0 ? first : line.minutes >= line.spanMinutes ? last : now;
  const shareOf = (mark: SunDayLine['rise']) =>
    mark === null ? null : mark.minutes / line.spanMinutes;
  // Sunrise and sunset are marks on the line: their times are spoken with the line's ends.
  const rise = line.rise === null ? null : words.sunrise(format.time(line.rise.at.hhmm));
  const set = line.set === null ? null : words.sunset(format.time(line.set.at.hhmm));
  return (
    <>
      <span className="hg-time-play">
        <IconButton
          label={playing ? words.sunPause : words.sunPlay}
          variant="surface"
          onClick={() => (playing ? moves.pauseSun() : moves.playSun(still))}
        >
          <ShellGlyph name={playing ? 'pause' : 'play'} size="sm" />
        </IconButton>
      </span>
      <div className="hg-time-line">
        <span className={wide ? 'hg-time-end' : 'hg-spoken-only'}>
          {wide ? <span aria-hidden="true">{format.time(line.first.hhmm)}</span> : null}
          <span className="hg-spoken-only">{first}</span>
          {rise === null ? null : <span className="hg-spoken-only">{rise}</span>}
        </span>
        <div className="hg-time-rail" data-down={down}>
          <TwilightOnLine rise={shareOf(line.rise)} set={shareOf(line.set)} dark={dark} />
          <ShadeOnLine part={shade.part} whole={shade.whole} partOnly={shade.partOnly} />
          <Slider
            value={line.minutes}
            min={0}
            max={line.spanMinutes}
            step={1}
            label={words.sunTimeOfDay}
            labelSpokenOnly
            steppers={false}
            format={() => spoken}
            words={sliderWords(t)}
            onInput={moves.slideSun}
          />
        </div>
        <span className={wide ? 'hg-time-end' : 'hg-spoken-only'}>
          {wide ? <span aria-hidden="true">{format.time(line.last.hhmm)}</span> : null}
          {set === null ? null : <span className="hg-spoken-only">{set}</span>}
          <span className="hg-spoken-only">{last}</span>
        </span>
      </div>
      {/* Drawn for the eye alone: the handle speaks the time, and a live region here would read it
          on every frame of a play. */}
      <span className="hg-time-now" aria-hidden="true">
        {now}
      </span>
    </>
  );
}

/**
 * The roof's shade, read and named, for its buttons and its times: none while there is no line or
 * no roof, and none on a polar night, which has no sun on the roof to shade — its line says the
 * sun stays down instead.
 */
function shadeShownOf(
  view: SunBarView | null,
  shade: SunShadeShown,
  roof: RoofName | undefined,
): { readonly shade: Exclude<SunShadeShown, { kind: 'none' }>; readonly roof: RoofName } | null {
  if (view === null || view.line === null || view.light === 'polar_night') return null;
  if (shade.kind === 'none' || roof === undefined) return null;
  return { shade, roof };
}

/**
 * The one time strip (board frames 1 to 15), the same in the 3D view and in LiDAR: thin rows with
 * no card behind them, so the scene shows between its parts. Row 1 the days and the date, which
 * opens the calendar, and the roof's shade buttons; row 2 Play, the day line — bright where the roof
 * has sun, dim where it is in shade — and the time; on a polar night with a twilight, row 3 says
 * the sun stays down. On an upright phone it has the foot alone
 * and carries its own ×; where the tools stand beside it, the Sun tool closes it. The sky is the
 * same in light and dark, so the strip is too.
 */
export function StudioTimeStrip({
  studio,
  words,
  alone,
  info,
  onInfo,
  footRef,
}: {
  studio: StudioScreen;
  words: StudioCanvasWords;
  /** An upright phone: the strip has the foot alone, with its own ×. */
  alone: boolean;
  /** The shade times are shown, from the info button. */
  info: boolean;
  onInfo: (open: boolean) => void;
  /** The strip holds the foot: the camera frames above it. */
  footRef: Ref<HTMLElement> | null;
}) {
  const { view, playing, chart, calendar, date } = studio.sunBar;
  const { moves, sunShade } = studio;
  const format = useFormat();
  const roof = studio.topMarks[studio.sunChartRoof]?.name;
  const shown = shadeShownOf(view, sunShade, roof);
  const shade = shown !== null;
  // The shade card went while its retry held the focus: the focus goes to the info button.
  useFocusBack(shade && (info || sunShade.kind === 'failed'), infoButton);
  if (view === null) return null;
  const far = studio.sunShadeFar;
  const height = (metres: number) => format.roofHeight(metres, studio.units);
  const doubt =
    far === null ? null : words.siteFit(far.line, height(far.mapM), height(Math.abs(far.byM)));
  const polarTwilight = view.light === 'polar_night' && view.line !== null;
  return (
    <section ref={footRef} className="hg-time-strip" data-alone={alone} aria-label={words.sun}>
      <Days
        chips={view.chips}
        day={view.day}
        date={view.date}
        calendar={calendar}
        shade={shade}
        chart={chart}
        info={info}
        doubt={doubt}
        onInfo={onInfo}
        words={words}
        moves={moves}
      />
      {date === null ? null : <DateCalendar open={calendar} date={date} moves={moves} />}
      {view.line === null ? (
        <p className="hg-time-down">
          <ShellGlyph name="moon" size="sm" tone="current" />
          {words.sunDown}
        </p>
      ) : (
        <DayLine
          line={view.line}
          dark={polarTwilight}
          down={view.sun === null}
          shade={sunShade.kind === 'known' ? sunShade : NO_SHADE}
          wide={!alone}
          playing={playing}
          words={words}
          moves={moves}
        />
      )}
      {alone ? (
        <span className="hg-time-close">
          <IconButton label={words.sunClose} variant="ghost" onClick={moves.closeSun}>
            <ShellGlyph name="close" size="sm" tone="current" />
          </IconButton>
        </span>
      ) : null}
      {/* A polar night with a twilight: its line, and the words that the sun stays down. */}
      {polarTwilight ? (
        <p className="hg-time-down" data-row="3">
          <ShellGlyph name="moon" size="sm" tone="current" />
          {words.sunDown}
        </p>
      ) : null}
      {/* On demand; a read that failed shows anyway, with its retry. */}
      {shown === null || !(info || shown.shade.kind === 'failed') ? null : (
        <ShadeTip open={info} onAway={() => onInfo(false)}>
          <ShadeLine
            shade={shown.shade}
            doubt={doubt}
            // The 3D view draws no neighbour or tree; LiDAR does, and the top view shows no sun.
            nearby={studio.view !== 'top' && !studio.lidar.view.on && studio.site.layers.length > 0}
            roof={words.sheetRoof(shown.roof)}
            words={words}
            onRetry={studio.site.retry}
          />
        </ShadeTip>
      )}
    </section>
  );
}
