import type { TranslatedText } from '@raylinea/contracts';
import type { CompassPoint, SunDay } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { shownAsSent } from './assembled';

type T = Translator['t'];

/**
 * The time strip's words: the day chips, the date chip, the day line, play,
 * the shade line, where the sun stands, and the sun chart's. Clock times and dates come formatted by the market.
 */
const SUN = {
  sun: /*i18n*/ { id: 'Sun' },
  // The chart before it can be drawn: the site's data on its way, not come, or none for this roof.
  chartLoading: /*i18n*/ { id: 'Loading the sun path…' },
  chartFailed: /*i18n*/ { id: 'The sun path did not open.' },
  chartNoData: /*i18n*/ { id: 'No height data here, so no sun path.' },
  days: /*i18n*/ { id: 'Day' },
  winter: /*i18n*/ { id: 'Winter' },
  summer: /*i18n*/ { id: 'Summer' },
  equinox: /*i18n*/ { id: 'Equinox' },
  today: /*i18n*/ { id: 'Today' },
  date: /*i18n*/ { id: '{day} {month}' },
  // The date chip's spoken name: it shows the date of the day picked, and opens the calendar.
  pickDate: /*i18n*/ { id: 'Pick a date: {date}' },
  timeOfDay: /*i18n*/ { id: 'Time of day' },
  play: /*i18n*/ { id: 'Play the day' },
  pause: /*i18n*/ { id: 'Pause' },
  close: /*i18n*/ { id: 'Close the sun' },
  down: /*i18n*/ { id: 'The sun stays down that day.' },
  sunrise: /*i18n*/ { id: 'Sunrise {time}' },
  // The day line's two ends: the sky's first light before sunrise and its last after sunset.
  firstLight: /*i18n*/ { id: 'First light {time}' },
  lastLight: /*i18n*/ { id: 'Last light {time}' },
  sunset: /*i18n*/ { id: 'Sunset {time}' },
  // Where the sun stands, as two short lines under the compass: its direction, then its height.
  standsAt: /*i18n*/ { id: '{degrees}° {point}' },
  standsUp: /*i18n*/ { id: '{up}° up' },
  below: /*i18n*/ { id: 'Below the horizon' },
  n: /*i18n*/ { id: 'N' },
  ne: /*i18n*/ { id: 'NE' },
  e: /*i18n*/ { id: 'E' },
  se: /*i18n*/ { id: 'SE' },
  s: /*i18n*/ { id: 'S' },
  sw: /*i18n*/ { id: 'SW' },
  w: /*i18n*/ { id: 'W' },
  nw: /*i18n*/ { id: 'NW' },
  chartTitle: /*i18n*/ { id: 'Sun path' },
  chartFrom: /*i18n*/ { id: 'Seen from the middle of {roof}' },
  chartPicture: /*i18n*/ { id: 'The sun’s paths over the skyline this roof sees' },
  shade: /*i18n*/ { id: 'Shade {times}' },
  shadeAnd: /*i18n*/ { id: '{first} and {second}' },
  noShade: /*i18n*/ { id: 'No shade' },
  // A roof's shade read over the whole roof: when part of it is in shade, and when all of it is.
  shadePart: /*i18n*/ { id: 'Part in shade {times}' },
  shadePartAll: /*i18n*/ { id: 'Part in shade {part} · all of it {all}' },
  // The time strip's shade line: whose shade it is, then when (`Roof 2 · Shade 07:00–07:50`).
  shadeOf: /*i18n*/ { id: '{roof} · {shade}' },
  // Under the shade line in the 3D view: the times count what the screen does not draw there.
  shadeNearby: /*i18n*/ { id: 'Counts nearby buildings and trees · see them in LiDAR' },
  chartClose: /*i18n*/ { id: 'Close the sun path' },
  // The small button at the end of the day chips that shows or hides the roof's shade times.
  shadeTimes: /*i18n*/ { id: 'Shade times' },
} as const;

/** The four main points' letters, which the road view's sides use too (`studio-road.ts`). */
export const POINT_LETTER = { north: SUN.n, east: SUN.e, south: SUN.s, west: SUN.w } as const;

const POINT: Record<CompassPoint, (typeof SUN)[CompassPoint]> = {
  n: SUN.n,
  ne: SUN.ne,
  e: SUN.e,
  se: SUN.se,
  s: SUN.s,
  sw: SUN.sw,
  w: SUN.w,
  nw: SUN.nw,
};

/** The PVGIS credit as its owner words it: never translated. */
const PVGIS_CREDIT =
  'Far hills: data and calculations based on PVGIS – © European Union, Joint Research Centre';

export function studioSunWords(t: T) {
  /** One day's shade, `times` each `7:00–7:50`; none says so. */
  /** Stretches of a day as one phrase: `7:00–7:50 and 17:30–17:55`. */
  const joined = (times: readonly string[]): string =>
    times.reduce((first, second) => t(SUN.shadeAnd, { first, second }));
  const shade = (times: readonly string[]): TranslatedText =>
    times.length === 0 ? t(SUN.noShade) : t(SUN.shade, { times: joined(times) });
  /**
   * A roof's shade read over the whole roof — `part` the times some of it is in shade, `all` the
   * times all of it is. One and the same times: the roof's shade, plainly. No time of all of it:
   * only the part's.
   */
  const roofShade = (part: readonly string[], all: readonly string[]): TranslatedText => {
    const whole = part.length === all.length && part.every((time, i) => time === all[i]);
    if (whole || part.length === 0) return shade(part);
    const times = joined(part);
    return all.length === 0
      ? t(SUN.shadePart, { times })
      : t(SUN.shadePartAll, { part: times, all: joined(all) });
  };
  return {
    sun: t(SUN.sun),
    sunDays: t(SUN.days),
    sunTimeOfDay: t(SUN.timeOfDay),
    sunPlay: t(SUN.play),
    sunPause: t(SUN.pause),
    sunClose: t(SUN.close),
    sunDown: t(SUN.down),
    sunBelow: t(SUN.below),
    /** A day chip: a season's name, or near the equator its date (`date`, from `sunDate`). */
    sunDay: (day: SunDay, date: TranslatedText): TranslatedText => {
      if (day === 'winter') return t(SUN.winter);
      if (day === 'summer') return t(SUN.summer);
      if (day === 'equinox') return t(SUN.equinox);
      return day === 'today' ? t(SUN.today) : date;
    },
    /** A day of the month and its short name: `21 Dec`. */
    sunDate: (day: number, month: string): TranslatedText => t(SUN.date, { day, month }),
    /** The date chip's spoken name, with the date it shows. */
    sunPickDate: (date: TranslatedText): TranslatedText => t(SUN.pickDate, { date }),
    sunrise: (time: string): TranslatedText => t(SUN.sunrise, { time }),
    sunFirstLight: (time: string): TranslatedText => t(SUN.firstLight, { time }),
    sunLastLight: (time: string): TranslatedText => t(SUN.lastLight, { time }),
    sunset: (time: string): TranslatedText => t(SUN.sunset, { time }),
    /** The sun's direction, `127° SE`, and under it its height, `25° up`. */
    sunStandsAt: (degrees: number, point: CompassPoint): TranslatedText =>
      t(SUN.standsAt, { degrees, point: t(POINT[point]) }),
    sunStandsUp: (up: number): TranslatedText => t(SUN.standsUp, { up }),
    sunPoint: (point: CompassPoint): TranslatedText => t(POINT[point]),
    sunChartTitle: t(SUN.chartTitle),
    sunChartFrom: (roof: string): TranslatedText => t(SUN.chartFrom, { roof }),
    sunChartPicture: t(SUN.chartPicture),
    sunChartClose: t(SUN.chartClose),
    sunShadeTimes: t(SUN.shadeTimes),
    /** Why the chart is not drawn yet: its data loading, failed, or none for this roof. */
    sunChartWait: (why: 'loading' | 'failed' | 'none') =>
      t(
        why === 'loading' ? SUN.chartLoading : why === 'failed' ? SUN.chartFailed : SUN.chartNoData,
      ),
    /** The time strip's shade line: the roof it is read for, then its shade on the day picked. */
    sunShadeOf: (
      roof: TranslatedText,
      part: readonly string[],
      all: readonly string[],
    ): TranslatedText => t(SUN.shadeOf, { roof, shade: roofShade(part, all) }),
    /** A day's shade over the whole roof, as the shade line says it: the sun chart's rows. */
    sunShadeIn: roofShade,
    /** Under the shade line in the 3D view, where the height map's neighbours and trees are not drawn. */
    sunShadeNearby: t(SUN.shadeNearby),
    sunPvgisCredit: shownAsSent(PVGIS_CREDIT),
  };
}
