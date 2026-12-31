import type {
  BasisCable,
  BasisCheck,
  BasisFrom,
  BasisGroup,
  BasisName,
  DrawingWords,
  StationHow,
} from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';
import type { DrawingFigures } from './drawing-figures';
import { energyPaperWords } from './energy-paper';
import { capitalised } from './in-line';
import { sentencesOf } from './list-of';
import { STRUCTURE_DISCLAIMER } from './structure-disclaimer';
import { plainWords } from './studio-approval-form';
import { studioSteelWords } from './studio-steel';
import { studioSteelEngineerWords } from './studio-steel-engineer';
import { frameNameOf } from './studio-steel-frame-named';
import { sizesSaid } from './studio-wiring-check-notes';
import { studioWiringChecksWords } from './studio-wiring-checks';

type T = Translator['t'];

/**
 * What the design basis report says: each value that a design was worked out from, and who says it. No word here says
 * that a value is enough: an engineer does.
 */
const GROUP: Readonly<Record<BasisGroup, MessageRef>> = {
  project: /*i18n*/ { id: 'Project' },
  place: /*i18n*/ { id: 'The place' },
  equipment: /*i18n*/ { id: 'Panels and inverter' },
  strings: /*i18n*/ { id: 'Strings' },
  cables: /*i18n*/ { id: 'Cables' },
  earth: /*i18n*/ { id: 'Earthing and LA' },
  steel: /*i18n*/ { id: 'Structure' },
  energy: /*i18n*/ { id: 'Energy' },
  starts: /*i18n*/ { id: 'Start values that nobody changed' },
  codes: /*i18n*/ { id: 'Codes' },
};

const NAME: Readonly<Record<BasisName, MessageRef>> = {
  toGrid: /*i18n*/ { id: 'Power to the grid' },
  coldest: /*i18n*/ { id: 'Coldest day' },
  hottest: /*i18n*/ { id: 'Hottest day' },
  sea: /*i18n*/ { id: 'Distance to the sea' },
  heat: /*i18n*/ { id: 'For each °C hotter' },
  mostVolts: /*i18n*/ { id: 'Most volts of a string' },
  mostFuse: /*i18n*/ { id: 'Biggest string fuse' },
  inString: /*i18n*/ { id: 'Strings' },
  rods: /*i18n*/ { id: 'LA' },
  frame: /*i18n*/ { id: 'Frame' },
  steel: /*i18n*/ { id: 'Steel' },
  strength: /*i18n*/ { id: 'Strength' },
  performance: /*i18n*/ { id: 'Performance ratio (PR)' },
  losses: /*i18n*/ { id: 'Losses' },
  fall: /*i18n*/ { id: 'Less each year after the first' },
  none: /*i18n*/ { id: 'Start values' },
};

const FROM: Readonly<Record<BasisFrom, MessageRef>> = {
  told: /*i18n*/ { id: 'As told for this site' },
  pin: /*i18n*/ { id: 'The pin on the map' },
  design: /*i18n*/ { id: 'The 3D design' },
  typed: /*i18n*/ { id: 'Typed by hand' },
  noStation: /*i18n*/ { id: 'No weather station is near' },
  farStations: /*i18n*/ { id: 'Weather stations that are far, so this is a start value' },
  panelSheet: /*i18n*/ { id: 'Datasheet of the panel' },
  inverterSheet: /*i18n*/ { id: 'Datasheet of the inverter' },
  measured: /*i18n*/ { id: 'Measured on the 3D design' },
  engineer: /*i18n*/ { id: 'An engineer checks it' },
  estimate: /*i18n*/ { id: 'An estimate for the district' },
  report: /*i18n*/ { id: 'The energy report of this design' },
  starts: /*i18n*/ { id: 'Raylinea’s own and the market’s start values: check each' },
};

const SOURCE = {
  station: /*i18n*/ { id: 'Weather station {station}, {km} away, {source}' },
  typedWarm: /*i18n*/ { id: 'Typed by hand. The weather station says {temperature}' },
  far: /*i18n*/ { id: 'It is far, so this is a start value' },
  weather: /*i18n*/ { id: 'Sun and weather of {from} to {to}' },
} as const;

/** What more is said of how a station's air is taken. */
const TAKEN: Readonly<Record<Exclude<StationHow, 'as_measured'>, MessageRef>> = {
  moved: /*i18n*/ { id: 'Changed for the height of the site' },
  unmoved: /*i18n*/ { id: 'The height is not known, so it is not changed for it' },
  far: SOURCE.far,
};

const SAID = {
  allToGrid: /*i18n*/ { id: 'All that the house does not use' },
  noneToGrid: /*i18n*/ { id: 'None (zero export)' },
  toGrid: /*i18n*/ { id: 'At most {power}' },
  seaMore: /*i18n*/ { id: 'More than {km}' },
  heatVolts: /*i18n*/ { id: 'Voc {percent}' },
  heatPower: /*i18n*/ { id: 'power {percent}' },
  heatVoltsNot: /*i18n*/ { id: 'Voc not known' },
  heatPowerNot: /*i18n*/ { id: 'power not known' },
  strings: /*i18n*/ {
    id: '{count, plural, one {# string} other {# strings}} of {panels, plural, one {# panel} other {# panels}}',
  },
  stringsRange: /*i18n*/ {
    id: '{count, plural, one {# string} other {# strings}} of {least, number} to {most, number} panels',
  },
  cables: /*i18n*/ { id: '{count, plural, one {# cable} other {# cables}}, {length} in all' },
  wires: /*i18n*/ { id: '{count, plural, one {# piece} other {# pieces}}, {length} in all' },
  carries: /*i18n*/ { id: '{cable} carries {amps} in air of {heat}' },
  noSize: /*i18n*/ { id: 'Size not known' },
  noWay: /*i18n*/ {
    id: '{count, plural, one {# cable} other {# cables}}, the way is not known',
  },
  noWaySome: /*i18n*/ {
    id: '{count, plural, one {The way of # cable is not known} other {The way of # cables is not known}}',
  },
  rods: /*i18n*/ { id: '{count, plural, one {# LA} other {# LAs}}, {height} high' },
  rodsRange: /*i18n*/ {
    id: '{count, plural, one {# LA} other {# LAs}}, {low} to {height} high',
  },
  noRods: /*i18n*/ { id: 'No LA in the design' },
  notChecked: /*i18n*/ { id: 'The app does not check it' },
  notRead: /*i18n*/ { id: 'Not read yet' },
  noStarts: /*i18n*/ { id: 'None is left in the design' },
} as const;

const CABLE: Readonly<Record<BasisCable, MessageRef>> = {
  dc: /*i18n*/ { id: 'DC cable' },
  combiner: /*i18n*/ { id: 'Combiner box cable' },
  battery: /*i18n*/ { id: 'Battery cable' },
  ac: /*i18n*/ { id: 'AC cable' },
  earth: /*i18n*/ { id: 'Earth wire' },
};

const CHECK: Readonly<Record<BasisCheck['kind'], MessageRef>> = {
  volts: /*i18n*/ { id: 'Volts of a string' },
  no_rule: /*i18n*/ { id: 'Volt limit' },
  input: /*i18n*/ { id: 'Amps of an input' },
  small: /*i18n*/ { id: 'AC lines' },
  parts: /*i18n*/ { id: 'Under the panels' },
  fuse: /*i18n*/ { id: 'String fuse' },
  dc_cable: CABLE.dc,
  combiners: /*i18n*/ { id: 'Combiner box' },
  battery_cable: CABLE.battery,
  ac_cable: CABLE.ac,
  hot_cable: CABLE.ac,
  breaker: /*i18n*/ { id: 'Breaker' },
  breaker_strength: /*i18n*/ { id: 'Breaker' },
  inside_metres: /*i18n*/ { id: 'Inside the house' },
  earth: /*i18n*/ { id: 'Earth pits' },
  surge_dc: /*i18n*/ { id: 'SPD' },
  surge_ac: /*i18n*/ { id: 'SPD' },
  leak: /*i18n*/ { id: 'Leakage' },
  la_low: /*i18n*/ { id: 'LA' },
  panel_guess: /*i18n*/ { id: 'Panel' },
};

const NOTE = {
  from: /*i18n*/ {
    id: 'Each value stands beside its source. A value in orange is over its limit, not known, not checked, or a start value.',
  },
  engineer: /*i18n*/ {
    id: 'The app does not say that a value is enough. An engineer checks each one and signs.',
  },
} as const;

/** What a panel gives less for each degree more: a percent, to the hundredth that its datasheet has. */
const HUNDREDTHS = { maximumFractionDigits: 2 };

/** Where a value is from, with the names and the figures of its source. */
function sourceWords(t: T, { wiring }: DrawingFigures): DrawingWords['basis']['from'] {
  return {
    ...plainWords(t, FROM),
    code: (code, source) => assembled([code, source].filter(Boolean).join(', ')),
    station: ({ station, km, source }, how) => {
      const place = t(SOURCE.station, { station, km: wiring.km(km), source });
      return how === 'as_measured' ? place : sentencesOf(t, place, t(TAKEN[how]));
    },
    typedWarm: (celsius) => t(SOURCE.typedWarm, { temperature: wiring.celsius(celsius) }),
    weather: ({ from, to }) => t(SOURCE.weather, { from: `${from}`, to: `${to}` }),
  };
}

function cablesSaid(t: T, { wiring }: DrawingFigures): DrawingWords['basis']['cables'] {
  return (cable, count, metres, lost) => {
    if (lost >= count) return t(SAID.noWay, { count });
    const some = cable === 'earth' ? SAID.wires : SAID.cables;
    const said = t(some, { count, length: wiring.metres(metres) });
    return lost === 0 ? said : sentencesOf(t, said, t(SAID.noWaySome, { count: lost }));
  };
}

export function drawingBasisWords(t: T, say: DrawingFigures): DrawingWords['basis'] {
  const { wiring, unit, lengthUnit } = say;
  const { frame, mixedName } = studioSteelWords(t);
  const engineer = studioSteelEngineerWords(t);
  const checks = studioWiringChecksWords(t);
  const { loss } = energyPaperWords(t);
  const { percent } = wiring;
  const heat = (value: number) => unit(value, '%', HUNDREDTHS);
  return {
    ...{ groups: plainWords(t, GROUP), names: plainWords(t, NAME), from: sourceWords(t, say) },
    toGrid: (kw) => {
      if (kw === null) return t(SAID.allToGrid);
      return kw === 0 ? t(SAID.noneToGrid) : t(SAID.toGrid, { power: say.kw(kw) });
    },
    celsius: wiring.celsius,
    sea: (km, more) => (more ? t(SAID.seaMore, { km: wiring.km(km) }) : wiring.km(km)),
    heat: (volts, power) =>
      [
        volts === null ? t(SAID.heatVoltsNot) : t(SAID.heatVolts, { percent: heat(volts) }),
        power === null ? t(SAID.heatPowerNot) : t(SAID.heatPower, { percent: heat(power) }),
      ].join(', '),
    strings: (count, least, most) =>
      least === most
        ? t(SAID.strings, { count, panels: most })
        : t(SAID.stringsRange, { count, least, most }),
    ...{ cable: plainWords(t, CABLE), cables: cablesSaid(t, say) },
    rods: (count, leastM, mostM) => {
      const [low, height] = [lengthUnit(leastM), lengthUnit(mostM)];
      return low === height
        ? t(SAID.rods, { count, height })
        : t(SAID.rodsRange, { count, low, height });
    },
    noRods: t(SAID.noRods),
    checks: plainWords(t, CHECK),
    check: (check) => {
      const { title, line } = checks.said(check, wiring);
      return { says: title, from: line };
    },
    frame: (of, code) => ({
      says: engineer.frame(frameNameOf(of, { frame, mixedName }), of.rows),
      from: engineer.frameFrom(of, code),
    }),
    carries: (pick, amps, heatC) =>
      t(SAID.carries, {
        cable: sizesSaid(t, [pick], wiring),
        amps: wiring.amps(amps),
        heat: wiring.celsius(heatC),
      }),
    noSize: t(SAID.noSize),
    ...{ notChecked: t(SAID.notChecked), notRead: t(SAID.notRead) },
    percent,
    losses: (lines) =>
      lines.map(({ name, percent: lost }) => `${loss(name)} ${percent(lost)}`).join(', '),
    starts: (starts) => capitalised(engineer.startsNamed(starts, null)),
    lossStarts: (losses) => losses.map(loss).join(', '),
    noStarts: t(SAID.noStarts),
    notes: [t(NOTE.from), t(NOTE.engineer), t(STRUCTURE_DISCLAIMER)],
  };
}
