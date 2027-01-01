import type {
  CodeWindShown,
  CycloneShown,
  WeatherChip,
  WeatherRead,
  WeatherSaid,
  WeatherScreen,
} from '@raylinea/data/react';
import {
  STEEL_GROWS_MM_A_METRE,
  SUN_ON_METAL_C,
  WEATHER_CYCLONE_REACH_KM,
  WEATHER_CYCLONES_SINCE_YEAR,
  WEATHER_NO_SNOW_ABOVE_C,
} from '@raylinea/domain';
import {
  bandWind,
  celsius,
  codeWindFigures,
  growth,
  km,
  length,
  mm,
  percent,
  type Say,
  speed,
  windSpeeds,
} from './weather-units';

/**
 * What the caption over the chips says for each chip (`W01`–`W07`): one title, a short line or two,
 * and where it comes from. Facts only: the words never judge the steel.
 */
export interface WeatherCaption {
  readonly title: string;
  readonly lines: readonly string[];
  readonly source: string | null;
  /** Who said the fact the title names: a tap on it shows the day it was read. */
  readonly said: WeatherSaid | null;
  /** The fact is still being asked: grey lines wait in its place. */
  readonly coming: boolean;
  /** The site has no district: one link to its details. */
  readonly toSite: boolean;
  /** An ask again failed before the fact came: *Try again* under the lines. */
  readonly retry: boolean;
}

/** The sources of a caption, each once, in the order named. */
const sourcesOf = (...sources: readonly (string | null | undefined)[]): string | null => {
  const named = [...new Set(sources.filter((one): one is string => (one ?? '') !== ''))];
  return named.length === 0 ? null : named.join('. ');
};

const plain = (title: string, extra: Partial<WeatherCaption> = {}): WeatherCaption => ({
  title,
  lines: [],
  source: null,
  said: null,
  coming: false,
  toSite: false,
  retry: false,
  ...extra,
});

/** A fact not in yet: still asked, or an ask again failed before it came (never not known). */
const coming = (say: Say, screen: WeatherScreen): WeatherCaption =>
  screen.failed === null
    ? plain(say.words.getting, { coming: true })
    : plain(say.words.failed, { lines: [say.words.failedWhy], retry: true });

function windSaid(say: Say, screen: WeatherScreen): WeatherCaption {
  const { words } = say;
  const read = screen.facts.wind_rose;
  if (read.kind === 'coming') return coming(say, screen);
  const wind = screen.wind;
  if (wind === null) return plain(words.wind.unknown, { source: read.said?.source ?? null });
  const { said } = wind;
  if (wind.loose) {
    const agree = say.format.number(wind.agree ?? 0);
    return plain(words.wind.loose, { lines: [words.wind.looseWhy(agree)], said });
  }
  const tenths = Math.round(wind.near / 10);
  const lines = [
    words.wind.hours(tenths, wind.way, windSpeeds(say, wind.lowKmh, wind.highKmh)),
    ...(wind.second === null ? [] : [words.wind.second(wind.second)]),
  ];
  const source =
    wind.agree === null
      ? sourcesOf(said.source, words.oneSource)
      : words.wind.agree(said.source, say.format.number(wind.agree));
  const title = wind.top ? words.wind.mostly(wind.way) : words.wind.from(wind.way);
  return plain(title, { lines, source, said });
}

function cycloneLine(say: Say, read: WeatherRead<'cyclones'>): string {
  const reach = km(say, WEATHER_CYCLONE_REACH_KM);
  if (read.kind !== 'known') return say.words.storm.cyclonesUnknown;
  const more = read.value.length - 1;
  if (more < 0) return say.words.storm.noCyclone(reach, WEATHER_CYCLONES_SINCE_YEAR);
  return more === 0 ? '' : say.words.storm.more(more, reach, WEATHER_CYCLONES_SINCE_YEAR);
}

function gustLine(say: Say, screen: WeatherScreen): string | null {
  const read = screen.facts.gust;
  if (read.kind !== 'known') return null;
  const { value } = read;
  const { gustKmh } = screen.storms;
  if (!('ms' in value)) return say.words.storm.noGust(km(say, value.withinKm));
  if (gustKmh === null) return null;
  return say.words.storm.gust(
    speed(say, gustKmh),
    value.station,
    km(say, value.km),
    say.format.date(value.day),
  );
}

/** A band with this share, in %, covers the whole district. */
const WHOLE = 100;

/** The code's wind as a title and its lines: which speed the app uses, and each band with its share, left out where one speed covers the whole district. */
function codeSaid(
  say: Say,
  code: Extract<CodeWindShown, { kind: 'bands' }>,
): { title: string; lines: string[] } {
  const { storm, codeWind } = say.words;
  const wind = codeWindFigures(say.format, code);
  const uses = codeWind.uses(wind);
  const whole = uses === null && code.bands.every((band) => band.share >= WHOLE);
  const bands = whole ? [] : code.bands;
  return {
    title: codeWind.said(wind),
    lines: [
      ...(uses === null ? [] : [uses]),
      storm.codeGust(code.years, code.code),
      ...bands.map((band) => storm.codeBand(percent(say, band.share), bandWind(say, band.kmh))),
    ],
  };
}

/** A cyclone passed near (`W03`): its name, day and distance, its agency's wind, and the code's gust. */
function cycloneSaid(
  say: Say,
  screen: WeatherScreen,
  nearest: CycloneShown,
  tail: readonly string[],
): Partial<WeatherCaption> & { readonly title: string } {
  const { storm, codeWind } = say.words;
  const code = screen.codeWind;
  const codeLine =
    code.kind === 'bands' ? [codeWind.sentence(codeWindFigures(say.format, code))] : [];
  const wind = nearest.kmh === null ? null : speed(say, nearest.kmh);
  return {
    title: storm.cyclone(nearest.name, km(say, nearest.km)),
    lines: [
      storm.cycloneDay(say.format.date(nearest.day), wind, nearest.agency),
      ...codeLine,
      ...tail,
    ],
  };
}

/** No cyclone near: the code's wind of the district, or why it is not here. */
function codeOrWhy(
  say: Say,
  code: CodeWindShown,
  tail: readonly string[],
): Partial<WeatherCaption> & { readonly title: string } {
  const { storm } = say.words;
  if (code.kind === 'bands') {
    const shown = codeSaid(say, code);
    return { title: shown.title, lines: [...shown.lines, ...tail], said: code.said };
  }
  if (code.kind === 'district') {
    return { title: storm.district, lines: [storm.districtWhy, ...tail], toSite: true };
  }
  const title = code.kind === 'district_unknown' ? storm.districtUnknown : storm.countryUnknown;
  return { title, lines: tail };
}

function stormsSaid(say: Say, screen: WeatherScreen): WeatherCaption {
  const { cyclones, gust } = screen.facts;
  const code = screen.codeWind;
  if (code.kind === 'coming' || cyclones.kind === 'coming') return coming(say, screen);
  const source = sourcesOf(
    code.kind === 'bands' ? sourcesOf(code.code, code.said.source) : null,
    cyclones.kind === 'known' ? cyclones.said.source : null,
    gust.kind === 'known' ? gust.said.source : null,
  );
  const tail = [cycloneLine(say, cyclones), gustLine(say, screen)].filter(
    (line): line is string => line !== null && line !== '',
  );
  const { nearest } = screen.storms;
  const { title, ...rest } =
    nearest === null || cyclones.kind !== 'known'
      ? codeOrWhy(say, code, tail)
      : { ...cycloneSaid(say, screen, nearest, tail), said: cyclones.said };
  return plain(title, { ...rest, source });
}

function edgesSaid(say: Say, screen: WeatherScreen): WeatherCaption {
  const { edge } = say.words;
  const { edges } = screen;
  if (edges === null) return plain(edge.unknown);
  const widths = edges.widthsM.map((w) => length(say, w)).join(', ');
  return plain(edge.title, {
    lines: [edge.count(edges.inStrip, edges.panels)],
    source: edge.source(widths, edges.source),
  });
}

function rainSaid(say: Say, screen: WeatherScreen): WeatherCaption {
  const { rain } = say.words;
  const day = screen.facts.rain_day;
  const hour = screen.facts.rain_hour;
  if (day.kind === 'coming') return coming(say, screen);
  const hourLine =
    hour.kind === 'known'
      ? rain.hour(mm(say, hour.value.mm), hour.value.years, hour.value.source)
      : rain.noHour;
  if (day.kind === 'unknown') return plain(rain.unknown, { lines: [hourLine] });
  const { value, said } = day;
  if (!('mm' in value)) {
    return plain(rain.noStation(km(say, value.withinKm)), { lines: [hourLine], said });
  }
  const { litres, roofs, drains, tapDrains, most, refused } = screen.rain;
  // A tap that set no drain says why in the place of how to set one, as the floor's own taps do; with
  // every slab full, no tap is asked for.
  const tapLine =
    refused !== null ? rain.refused(refused) : most !== null ? rain.full(most) : rain.tap(drains);
  const lines = [
    ...(litres === null ? [] : [rain.litres(roofs, say.format.number(litres))]),
    ...(drains > 0 ? [rain.drains(drains)] : []),
    ...(tapDrains ? [tapLine] : []),
    hourLine,
  ];
  const source = rain.source(said.source, value.station, say.format.date(value.day));
  return plain(rain.title(mm(say, value.mm)), {
    lines,
    // The source's sentence ends with its own stop: the next one follows after a space.
    source: said.oneSource ? `${source} ${say.words.oneSource}` : source,
    said,
  });
}

function heatSaid(say: Say, screen: WeatherScreen): WeatherCaption {
  const { heat } = say.words;
  const read = screen.facts.heat;
  if (read.kind === 'coming') return coming(say, screen);
  if (read.kind === 'unknown') return plain(heat.unknown);
  const { value, said } = read;
  if (!('highC' in value)) return plain(heat.noStation(km(say, value.withinKm)), { said });
  const [low, high] = [celsius(say, value.lowC), celsius(say, value.highC)];
  const { growthMm, sunC } = screen.heat;
  const title = growthMm === null ? heat.air(low, high) : heat.grows(growth(say, growthMm));
  return plain(title, {
    lines:
      sunC === null ? [] : [heat.span(low, celsius(say, sunC), high, celsius(say, SUN_ON_METAL_C))],
    source: heat.source(
      said.source,
      value.station,
      km(say, value.km),
      say.format.withUnit(STEEL_GROWS_MM_A_METRE, 'mm', { maximumFractionDigits: 3 }),
    ),
    said,
  });
}

function snowSaid(say: Say, screen: WeatherScreen): WeatherCaption {
  const { snow } = say.words;
  const read = screen.facts.snow;
  if (read.kind === 'coming') return coming(say, screen);
  if (read.kind === 'unknown') return plain(snow.unknown);
  const { value, said } = read;
  if ('none' in value) {
    return plain(snow.none, {
      lines: [snow.noneWhy(celsius(say, WEATHER_NO_SNOW_ABOVE_C))],
      source: said.source,
      said,
    });
  }
  return plain(snow.title(say.format.withUnit(value.cm, 'cm')), {
    lines: [snow.day(say.format.date(value.day))],
    source: said.source,
    said,
  });
}

const CAPTIONS: Readonly<
  Record<Exclude<WeatherChip, 'all'>, (say: Say, screen: WeatherScreen) => WeatherCaption>
> = {
  wind: windSaid,
  storms: stormsSaid,
  edges: edgesSaid,
  rain: rainSaid,
  heat: heatSaid,
  snow: snowSaid,
};

/** The caption of a chip; `null` for All facts, which is a list of its own. */
export function weatherCaptionOf(say: Say, screen: WeatherScreen): WeatherCaption | null {
  return screen.on === 'all' ? null : CAPTIONS[screen.on](say, screen);
}
