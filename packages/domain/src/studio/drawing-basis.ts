import { WIRED_LOSSES, type WiredLoss } from '../format/energy-facts';
import type { BasisFact, BasisSaid } from './design-basis';
import type { StudioDocument } from './document';
import type { BasisAsk, DrawingBasis } from './drawing-basis-ask';
import { cableRows, checksOf, earthRowsOf, stringRowsOf } from './drawing-basis-electric';
import { basisRow, checkRows, knownRow, togetherByName, toldRow } from './drawing-basis-rows';
import { equipmentRows } from './drawing-basis-sheets';
import { steelRows } from './drawing-basis-steel';
import { BASIS_GROUPS, type BasisGroup, type StationHow } from './drawing-basis-words';
import { highestRoof } from './drawing-cover';
import { kindsOn, modelsOn, supplyOf } from './drawing-line-facts';
import { planOf } from './drawing-planned';
import { standardsOf } from './drawing-standards';
import { powerSaid } from './drawing-system';
import type { DrawingWords } from './drawing-words';
import { ENERGY_SET } from './hand-energy';
import { engineerFramesOf } from './steel-engineer';
import { startsOf } from './steel-engineer-starts';
import type { WiringAir } from './wiring';
import { dawnPassed } from './wiring-air';
import type { WiringCheck } from './wiring-check-kinds';
import { feedingOf, linesOf } from './wiring-lines';
import { leftOf, type YearLossName } from './year-loss';

/**
 * The design basis report: every value that a design was worked out from, and where each is from. The same sums as its
 * drawings and as the lists of its steps, so no two papers of a design say another value.
 */

function projectRows(ask: DrawingBasis, words: DrawingWords): readonly BasisFact[] {
  const { site, wired, people, rules, document } = ask;
  const { basis, cover, kw, electric } = words;
  const { from, names } = basis;
  const { facts } = cover;
  const isJoined = wired?.wiring.grid !== 'none';
  const supply = supplyOf({ wired: { facts: rules.facts }, site });
  const power = powerSaid(document, words);
  const { pin, sanctionedLoadKw: load } = site;
  return [
    knownRow(facts.customer, people.customer, from.told, words),
    knownRow(facts.address, site.address, from.told, words),
    knownRow(facts.pin, pin && cover.pin(pin.latitude, pin.longitude), from.pin, words),
    basisRow(facts.power, power, from.design, power === words.noPower),
    ...(isJoined
      ? [
          knownRow(facts.discom, site.utilityOperator, from.told, words),
          knownRow(facts.load, load === null ? null : kw(load), from.told, words),
          knownRow(
            electric.facts.names.supply,
            supply && electric.facts.supply(supply),
            from.told,
            words,
          ),
          ...(wired === null
            ? []
            : [basisRow(names.toGrid, basis.toGrid(wired.wiring.exportKw ?? null), from.design)]),
        ]
      : [basisRow(electric.facts.names.supply, electric.facts.noGrid, from.design)]),
  ];
}

/** How the air of a station is taken: only a colder dawn or a hotter day is changed for the height of the site. */
function howTaken({ from, station }: WiringAir, isMeasured: boolean): StationHow {
  if (from !== 'station') return 'far';
  if (station?.higherM == null) return 'unmoved';
  return isMeasured ? 'as_measured' : 'moved';
}

/** The air that the strings are cut for; with no wiring yet, what they would be cut for. */
function airRows(ask: DrawingBasis, words: DrawingWords): readonly BasisFact[] {
  const { basis, unknown } = words;
  const { names, from, celsius } = basis;
  const air = ask.wired?.wiring.air ?? ask.airOurs;
  if (air === null) {
    return [names.coldest, names.hottest].map((name) =>
      toldRow(name, ask.weather.heat, words, () => [unknown, from.noStation, true]),
    );
  }
  if (air.from === 'typed') {
    const warmer = dawnPassed(air.coldC, ask.airOurs);
    return [
      basisRow(
        names.coldest,
        celsius(air.coldC),
        warmer === null ? from.typed : from.typedWarm(warmer),
        warmer !== null,
      ),
      basisRow(names.hottest, celsius(air.hotC), from.typed),
    ];
  }
  const { station } = air;
  const said = (name: string, value: number, measured: number | undefined): BasisFact => {
    const how = howTaken(air, value === measured);
    const place =
      station === null ? from.noStation : from.station({ ...station, station: station.name }, how);
    return basisRow(name, celsius(value), place, how === 'far' || how === 'unmoved');
  };
  const hottest = said(names.hottest, air.hotC, station?.highC);
  return [
    said(names.coldest, air.coldC, station?.lowC),
    // Of the far stations only the coldest is kept: the hottest day may be of another one.
    air.from === 'far_station' ? { ...hottest, from: from.farStations } : hottest,
  ];
}

function placeRowsOf(ask: DrawingBasis, words: DrawingWords): readonly BasisFact[] {
  const { place, weather, sources, mount } = ask;
  const { basis, cover } = words;
  const { from, names } = basis;
  const { facts } = cover;
  const coded = (key: 'wind' | 'quake'): string => {
    const value = weather[key];
    const code = value !== null && value !== 'unread' && 'code' in value ? value.code : '';
    return from.code(code, sources[key] ?? '');
  };
  const highest = highestRoof(ask);
  return [
    ...airRows(ask, words),
    toldRow(facts.wind, place.wind, words, ({ low, high }) => [
      cover.wind(low, high),
      coded('wind'),
    ]),
    knownRow(facts.land, place.land, from.design, words),
    toldRow(facts.quake, place.quake, words, (zones) => [zones.join(', '), coded('quake')]),
    toldRow(names.sea, weather.sea, words, (sea) => [
      'km' in sea ? basis.sea(sea.km, false) : basis.sea(sea.moreThanKm, true),
      sources.sea ?? '',
    ]),
    ...(mount === 'ground' || highest === null
      ? []
      : [
          basisRow(
            facts.height,
            words.place.over({ lowM: highest.topM, topM: highest.topM }, highest.known),
            from.design,
            !highest.known,
          ),
        ]),
  ];
}

const PERCENT = 100;

/** Whether the datasheet of every panel in the design says this. */
const isOnSheets = (
  document: StudioDocument,
  fact: 'firstYearFallPct' | 'yearlyFallPct',
): boolean => kindsOn(document).every(({ spec }) => spec[fact] != null);

function energyRows({ year, document }: DrawingBasis, words: DrawingWords): readonly BasisFact[] {
  const { basis, cover } = words;
  const { from, names } = basis;
  const whole = toldRow(cover.facts.year, year, words, ({ kwh, months, losses }) => {
    const isEstimate = losses?.years == null && months === null;
    const said = isEstimate ? from.estimate : from.report;
    return [cover.year(kwh), losses?.years ? from.weather(losses.years) : said, isEstimate];
  });
  if (year === null || year === 'unread') return [whole];
  const { losses, yearlyFallPercent } = year;
  const isFallSaid = isOnSheets(document, 'yearlyFallPct');
  return [
    whole,
    ...(losses?.fromSun
      ? [basisRow(names.performance, basis.percent(PERCENT * leftOf(losses.lines)), from.report)]
      : []),
    ...(losses === undefined || losses.lines.length === 0
      ? []
      : [basisRow(names.losses, basis.losses(losses.lines), from.report)]),
    ...(yearlyFallPercent === undefined
      ? []
      : [
          basisRow(
            names.fall,
            basis.percent(yearlyFallPercent),
            isFallSaid ? from.panelSheet : from.starts,
            !isFallSaid,
          ),
        ]),
  ];
}

/** The losses of the wiring that are only usual ones: all with no wiring, else those of inverters that do not say theirs. */
function usualLosses(ask: DrawingBasis): readonly WiredLoss[] {
  const wired = feedingOf(ask.wired);
  if (wired === null) return WIRED_LOSSES;
  const isSaid =
    linesOf(wired.wiring).length === 0 &&
    modelsOn(wired).every(({ spec }) => spec?.efficiencyPct != null);
  return isSaid ? [] : ['inverter'];
}

/** The losses of the year that nobody set, and that no datasheet says. */
function lossStarts(ask: DrawingBasis): readonly YearLossName[] {
  const { document } = ask;
  const set = document.energy?.losses ?? {};
  const isFirstSaid = isOnSheets(document, 'firstYearFallPct');
  return [
    ...ENERGY_SET.filter(
      (name) => set[name] === undefined && !(name === 'first_year' && isFirstSaid),
    ),
    ...usualLosses(ask),
  ];
}

function startRows(
  ask: DrawingBasis,
  { used }: ReturnType<typeof engineerFramesOf>,
  checks: readonly WiringCheck[],
  words: DrawingWords,
): readonly BasisFact[] {
  const { basis } = words;
  const { names, from } = basis;
  const [steel, losses] = [startsOf(used, ask.document), lossStarts(ask)];
  const rows = [
    ...(steel.length === 0 ? [] : [basisRow(names.steel, basis.starts(steel), from.starts, true)]),
    ...checkRows(checks, 'starts', words),
    ...(losses.length === 0
      ? []
      : [basisRow(names.losses, basis.lossStarts(losses), from.starts, true)]),
  ];
  return rows.length === 0 ? [basisRow(names.none, basis.noStarts, null)] : rows;
}

function codeRows(ask: DrawingBasis, { cover, none }: DrawingWords): readonly BasisFact[] {
  const { document, wired, steel, place, standards } = ask;
  const has = { document, wired, steel: steel !== null, bySea: place.bySea === true };
  const named = standardsOf(standards, has);
  return named.length === 0
    ? [basisRow(cover.noStandards, none, null, true)]
    : named.map(({ about, names }) => basisRow(cover.about[about], names.join(' · '), null));
}

/** What the report of a design says, group by group. */
export function basisOf(asked: BasisAsk, words: DrawingWords): BasisSaid {
  const { basis, cover } = words;
  const ask: DrawingBasis = { ...asked, ...planOf(asked) };
  const wired = feedingOf(ask.wired);
  const checks = wired === null ? [] : checksOf(ask, wired);
  const steel = engineerFramesOf(ask.document, ask.market);
  const notMade = (name: string) => [basisRow(name, cover.notMade, null, true)];
  const groups: Readonly<Record<BasisGroup, readonly BasisFact[]>> = {
    project: projectRows(ask, words),
    place: placeRowsOf(ask, words),
    equipment: equipmentRows(ask, words),
    strings: wired === null ? notMade(basis.names.inString) : stringRowsOf(wired, checks, words),
    cables: wired === null ? notMade(basis.cable.dc) : cableRows(wired, checks, words),
    earth: earthRowsOf(ask, wired, checks, words),
    steel: steelRows(ask, steel.frames, ask.market, words),
    energy: energyRows(ask, words),
    starts: startRows(ask, steel, checks, words),
    codes: codeRows(ask, words),
  };
  return {
    groups: BASIS_GROUPS.map((group) => ({
      title: basis.groups[group],
      facts: togetherByName(groups[group]),
    })),
    notes: basis.notes,
  };
}
