'use client';
import type { SiteDataWire } from '@raylinea/contracts';
import {
  type Coordinate,
  calendarDayIso,
  calendarDayOfIso,
  chartAzimuth,
  type Read,
  type StudioView,
  type SunBarView,
  type SunChart,
  type SunDay,
  type SunPick,
  sceneSunAt,
  siteTimeZoneOf,
  sunBarAt,
  sunBarDayOf,
  sunChartPoints,
  sunChartStartOf,
  sunPickDate,
  sunPickDay,
  sunPickedOf,
  sunPickOnLine,
  sunPickReopened,
  sunPickSlid,
} from '@raylinea/domain';
import { useCallback, useEffect, useInsertionEffect, useMemo, useRef, useState } from 'react';
import { useSunPlay } from './sun-play';
import { type SceneLightView, sceneLightViewOf } from './sun-sky-view';

/** The time strip's moves. */
export interface SunBarMoves {
  /**
   * The strip opens, in the 3D view or LiDAR: on the day and the time the person last picked, else
   * on today, now.
   */
  openSun(): void;
  /** × or the Sun tool: the strip closes and the scene goes back to now; the view stays. */
  closeSun(): void;
  pickSunDay(day: SunDay): void;
  /**
   * A date of the person's own, as the calendar writes it (`2027-02-14`); it closes the calendar.
   * Text that is no day picks nothing.
   */
  pickSunDate(date: string): void;
  /** The date chip opens the calendar over the strip, or puts it away. */
  showSunCalendar(open: boolean): void;
  /** The handle moved to `minutes` after sunrise; a play in hand pauses. */
  slideSun(minutes: number): void;
  /** Play the day to sunset, 30 minutes of sun a second, or under Reduce Motion (`still`) hour by hour. */
  playSun(still: boolean): void;
  pauseSun(): void;
  /** The sun path and shade times (board G10), over the bar. */
  showSunChart(open: boolean): void;
}

export interface SunBarState {
  /** The bar as it shows; `null` while it is closed. */
  readonly view: SunBarView | null;
  readonly playing: boolean;
  /** The sun chart is open over the bar. */
  readonly chart: boolean;
  /** The calendar is open over the strip, for a date of the person's own. */
  readonly calendar: boolean;
  /** The day picked as the calendar writes it (`2026-12-02`); `null` while the strip is closed. */
  readonly date: string | null;
}

/**
 * The time strip's pick, its play and the sun the scene is lit by: the picked moment's sun while
 * the strip is open, else the real sun for the site now (its noon after dark), read once for the
 * opening. One strip serves the 3D view and LiDAR, so a change of view keeps the pick (B1).
 * The site's clock is its time zone, from the site data; until that comes, the company's time
 * zone (right for a market of one zone); at sea, the hour zone its longitude lies in.
 */
export function useSunBar({
  pin,
  read,
  zone,
}: {
  pin: Coordinate | null;
  read: Read<SiteDataWire>;
  /** The company's time zone: the site's clock until the site data names the site's own. */
  zone: string;
}): {
  view: { light: SceneLightView | null; sunBar: SunBarState };
  moves: SunBarMoves;
} {
  const [sun, setSun] = useState<SunHeld | null>(null);
  const [playing, setPlaying] = useState<{ still: boolean } | null>(null);
  const [chart, setChart] = useState(false);
  const [calendar, setCalendar] = useState(false);
  const opened = useRef(Date.now());
  // The site's own zone once the data names it — at sea, the hour zone of its longitude.
  const data = read.kind === 'ready' ? read.value : null;
  const timeZone =
    pin === null ? null : data === null ? zone : siteTimeZoneOf(data.timeZone, pin.longitude);
  const opening = useMemo(() => (pin === null ? null : sceneSunAt(pin, opened.current)), [pin]);
  // The day is worked once for the day, the place and the clock; a play moves only the moment.
  const shown = sun?.open ? sun : null;
  // The site's own clock becomes known under a pick the company's clock stood in for: the pick is
  // brought onto its day's line by the site's clock, so the handle and the sun are never off it.
  useEffect(() => {
    if (pin === null || timeZone === null) return;
    setSun((held) => {
      if (held === null) return held;
      const pick = sunPickOnLine(held.pick, pin, timeZone, held.nowMs);
      return pick === held.pick ? held : { ...held, pick };
    });
  }, [pin, timeZone]);
  // A chip's key or the date itself: the same value at every moment of the pick's day.
  const picked = shown === null ? null : sunPickedOf(shown.pick);
  const nowMs = shown?.nowMs ?? null;
  const today = useMemo(
    () =>
      picked === null || nowMs === null || pin === null || timeZone === null
        ? null
        : sunBarDayOf(picked, pin, timeZone, nowMs),
    [picked, nowMs, pin, timeZone],
  );
  const atMs = shown?.pick.atMs ?? null;
  const view = useMemo(
    () =>
      today === null || atMs === null || pin === null || timeZone === null
        ? null
        : sunBarAt(today, atMs, pin, timeZone),
    [today, atMs, pin, timeZone],
  );
  // The person's own change of the day or the time: it makes the pick theirs, kept past a close.
  const change = useCallback(
    (to: (pick: SunPick, nowMs: number) => SunPick) =>
      setSun((held) =>
        held === null || !held.open
          ? held
          : { ...held, pick: to(held.pick, held.nowMs), own: true },
      ),
    [],
  );
  useSunPlay(view, timeZone, playing, change, () => setPlaying(null));
  // The same light and the same bar while the day and the time stay: a part that shows only the
  // sun renders again only when the sun moves. With the bar open, the true sun lights the scene,
  // up or down (S2.3); closed, the scene's opening sun.
  const lit = view === null ? opening : view.trueSun;
  const light = useMemo(() => (lit === null ? null : sceneLightViewOf(lit)), [lit]);
  const isPlaying = playing !== null;
  const charted = chart && view !== null;
  const dated = calendar && view !== null;
  const date = today === null ? null : calendarDayIso(today.date);
  const sunBar = useMemo(
    () => ({ view, playing: isPlaying, chart: charted, calendar: dated, date }),
    [view, isPlaying, charted, dated, date],
  );
  const ready = (then: (place: Coordinate, clock: string) => void) => {
    if (pin !== null && timeZone !== null) then(pin, timeZone);
  };
  return {
    view: { light, sunBar },
    moves: {
      openSun: () =>
        ready((place, clock) => {
          const now = Date.now();
          setSun((held) => {
            const kept = held?.own === true ? held : null;
            const pick = sunPickReopened(kept, place, clock, now);
            return { pick, nowMs: now, open: true, own: kept !== null };
          });
        }),
      closeSun: () => {
        setPlaying(null);
        setChart(false);
        setCalendar(false);
        // A pick the person made waits for the next opening; an untouched one is let go.
        setSun((held) => (held === null || !held.own ? null : { ...held, open: false }));
      },
      pickSunDay: (day) =>
        ready((place, clock) => {
          setPlaying(null);
          setCalendar(false);
          change((at, now) => sunPickDay(at, day, place, clock, now));
        }),
      pickSunDate: (date) =>
        ready((place, clock) => {
          const on = calendarDayOfIso(date);
          if (on === null) return;
          setPlaying(null);
          setCalendar(false);
          change((at, now) => sunPickDate(at, on, place, clock, now));
        }),
      showSunCalendar: setCalendar,
      // A drag pauses the play (board frame 4): a play that went on would run the handle away
      // from under the finger and jump it back. Play goes on from where the handle is left.
      slideSun: (minutes) => {
        const line = view?.line;
        if (line == null) return;
        setPlaying(null);
        change((at) => sunPickSlid(at, line, minutes));
      },
      playSun: (still) => {
        const line = view?.line;
        if (line == null) return;
        // From sunset, play starts the day again.
        if (view?.line?.minutes === line.spanMinutes) {
          change((at) => ({ ...at, atMs: line.fromMs }));
        }
        setPlaying({ still });
      },
      pauseSun: () => setPlaying(null),
      showSunChart: setChart,
    },
  };
}

/**
 * The strip's pick as the hook holds it (B1): open, or closed with a pick the person made — kept
 * for the next opening, in the 3D view or LiDAR — and the now its day chips were read at.
 */
interface SunHeld {
  readonly pick: SunPick;
  readonly nowMs: number;
  readonly open: boolean;
  /** The person changed the day or the time: the pick is theirs. */
  readonly own: boolean;
}

/**
 * The view's one setter: every way to the top view — picked, the pencil, the faces, the stairs —
 * closes the time strip on the way, as the sun and its shade live in 3D.
 */
export function viewSetterOf(
  setView: (next: StudioView) => void,
  closeSun: () => void,
): (next: StudioView) => void {
  return (next) => {
    if (next === 'top') closeSun();
    setView(next);
  };
}

/**
 * The strip closes where it has no sun to show (`stripHasPlace`): the street photo big put back
 * beside the design or closed, or its line-up sheet opened over it (board frame 11). A way to the
 * top view closes it on the way (`viewSetterOf`); the road view's ways close it here.
 */
export function useStripPlace(open: boolean, place: boolean, closeSun: () => void): void {
  const close = useRef(closeSun);
  useInsertionEffect(() => {
    close.current = closeSun;
  });
  useEffect(() => {
    if (open && !place) close.current();
  }, [open, place]);
}

/** A part over the time strip (a roof's sheet, Roofs, LiDAR's card) pauses its play; it stays paused. */
export function usePauseWhenCovered(covered: boolean, pause: () => void) {
  useEffect(() => {
    if (covered) pause();
  }, [covered, pause]);
}

/** The acts that close the calendar, the sun chart and the time strip, for the way back (`studioBack`). */
export function sunBackOf(
  moves: Pick<SunBarMoves, 'showSunChart' | 'showSunCalendar' | 'closeSun'>,
) {
  return {
    closeSunCalendar: () => moves.showSunCalendar(false),
    closeSunChart: () => moves.showSunChart(false),
    closeSun: moves.closeSun,
  };
}

/**
 * The sun chart's compass (board G10): its points round from the start no day's sun passes, and
 * where an azimuth lies round from it, so every day draws as one arc.
 */
export function sunChartAxisOf(chart: SunChart | null) {
  const start = sunChartStartOf(chart?.days.map((day) => day.curve) ?? []);
  return {
    points: sunChartPoints(start),
    round: (azimuth: number) => chartAzimuth(azimuth, start),
  };
}
