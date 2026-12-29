import type { ElectricWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { DrawingFigures } from './drawing-figures';

type T = Translator['t'];

/** The lists beside the single line diagram, the facts of its column, and its notes. */

const LIST = {
  parts: /*i18n*/ { id: 'Parts' },
  number: /*i18n*/ { id: 'No.' },
  part: /*i18n*/ { id: 'Part' },
  rating: /*i18n*/ { id: 'Rating' },
  strings: /*i18n*/ { id: 'Strings' },
  string: /*i18n*/ { id: 'String' },
  lines: /*i18n*/ { id: 'Lines of small inverters' },
  panels: /*i18n*/ { id: 'Panels' },
  input: /*i18n*/ { id: 'Input' },
  loss: /*i18n*/ { id: 'Loss' },
  voltsAt: /*i18n*/ { id: 'At {celsius}' },
  inverters: /*i18n*/ { id: 'Inverters' },
  inverter: /*i18n*/ { id: 'No.' },
  make: /*i18n*/ { id: 'Make' },
  models: /*i18n*/ { id: 'Inverter models' },
  dcVolts: /*i18n*/ { id: 'DC volts' },
  eachInput: /*i18n*/ { id: 'Each DC input' },
  seeCables: /*i18n*/ { id: 'Cables W1 and on: see the cable schedule, E-07' },
  signs: /*i18n*/ { id: 'Names and signs' },
  installer: /*i18n*/ { id: 'Installer' },
  engineer: /*i18n*/ { id: 'Engineer' },
  customer: /*i18n*/ { id: 'Customer' },
  name: /*i18n*/ { id: 'Name' },
  sign: /*i18n*/ { id: 'Sign' },
  date: /*i18n*/ { id: 'Date' },
} as const;

const SIGN = {
  panel: /*i18n*/ { id: 'Panel' },
  isolator: /*i18n*/ { id: 'Isolator' },
  breaker: /*i18n*/ { id: 'Breaker' },
  fuse: /*i18n*/ { id: 'Fuse' },
  relay: /*i18n*/ { id: 'Leakage relay' },
  surge: /*i18n*/ { id: 'SPD, to earth' },
  earth: /*i18n*/ { id: 'Earth' },
  meter: /*i18n*/ { id: 'Meter' },
  battery: /*i18n*/ { id: 'Battery' },
  optimiser: /*i18n*/ { id: 'Optimiser' },
  small: /*i18n*/ { id: 'Small inverter' },
  several: /*i18n*/ { id: 'Several alike' },
} as const;

const FACT = {
  panel: /*i18n*/ { id: 'Panel' },
  inverter: /*i18n*/ { id: 'Inverter' },
  plant: /*i18n*/ { id: 'Plant' },
  power: /*i18n*/ { id: 'Power' },
  bothSides: /*i18n*/ { id: '{watt}, bifacial' },
  ac: /*i18n*/ { id: 'AC' },
  many: /*i18n*/ { id: 'Panels, strings' },
  ratio: /*i18n*/ { id: 'DC, AC, DC to AC' },
  supply: /*i18n*/ { id: 'Supply' },
  load: /*i18n*/ { id: '{powerCompany}, load' },
  limit: /*i18n*/ { id: 'Limit on a house, DC' },
  level: /*i18n*/ { id: 'Fault level at meter' },
  works: /*i18n*/ { id: '{fromV, number} to {toV, number}, limit {mostV, number}' },
  takes: /*i18n*/ { id: '{amps}, short circuit {short}' },
  phases: /*i18n*/ { id: '{phases}-phase, {volts}' },
  noPhases: /*i18n*/ { id: 'Phases not known' },
  noGrid: /*i18n*/ { id: 'No grid' },
  ask: /*i18n*/ { id: 'Ask, not known' },
} as const;

const NOTE = {
  noFuse: /*i18n*/ {
    id: '{count, plural, one {No string fuse: an input has 1 string.} other {No string fuse: an input has # strings at most.}}',
  },
  stops: /*i18n*/ { id: 'The inverter stops when the grid is off.' },
  lightning: /*i18n*/ { id: 'LA on the roof, so the SPDs are type 1+2.' },
  inside: /*i18n*/ { id: 'The inverter also has SPDs inside. Read its datasheet.' },
  leak: /*i18n*/ {
    id: 'RCCB: only where the inverter has none inside. Its manual gives the size.',
  },
  dcBox: /*i18n*/ { id: '{dcBox}: on the wall beside the inverter.' },
  earthPanels: /*i18n*/ { id: 'panels and MMS' },
  earthInverter: /*i18n*/ { id: 'inverter and boxes' },
  earthLightning: /*i18n*/ { id: 'LA' },
  earthOne: /*i18n*/ { id: 'All earth wires go to one pit.' },
  earthEach: /*i18n*/ { id: 'Earth pits, one each: {pits}.' },
  load: /*i18n*/ { id: 'The sanctioned load must go up first: solar is more than it.' },
  checked: /*i18n*/ { id: 'An engineer checks each symbol and each rating.' },
} as const;

export function drawingLineListWords(
  t: T,
  say: DrawingFigures,
  part: ElectricWords['lists']['part'],
): Pick<ElectricWords, 'lists' | 'facts' | 'notes'> {
  const make = t(LIST.make);
  const openShort = 'Voc, Isc';
  const pit = {
    panels: t(NOTE.earthPanels),
    inverter: t(NOTE.earthInverter),
    lightning: t(NOTE.earthLightning),
  };
  return {
    lists: {
      part,
      parts: {
        title: t(LIST.parts),
        heads: { number: t(LIST.number), part: t(LIST.part), rating: t(LIST.rating) },
      },
      strings: {
        title: t(LIST.strings),
        heads: {
          ...{ string: t(LIST.string), panels: t(LIST.panels), input: t(LIST.input) },
          ...{ short: 'Isc', power: t(FACT.power), loss: t(LIST.loss) },
        },
      },
      lines: t(LIST.lines),
      voltsAt: (celsius) => t(LIST.voltsAt, { celsius: say.celsius(celsius) }),
      boxes: {
        title: t(LIST.inverters),
        heads: {
          ...{ inverter: t(LIST.inverter), make, strings: t(LIST.strings) },
          ...{ dc: 'DC', ac: 'AC', ratio: 'DC/AC' },
        },
      },
      kinds: {
        title: t(LIST.panels),
        heads: {
          ...{ make, power: t(FACT.power), open: 'Voc', short: 'Isc', works: 'Vmp' },
          current: 'Imp',
        },
      },
      models: {
        title: t(LIST.models),
        heads: { make, volts: t(LIST.dcVolts), input: t(LIST.eachInput), ac: t(FACT.ac) },
      },
      seeCables: t(LIST.seeCables),
      signs: {
        title: t(LIST.signs),
        who: [t(LIST.installer), t(LIST.engineer), t(LIST.customer)],
        lines: [t(LIST.name), t(LIST.sign), t(LIST.date)],
      },
      symbols: {
        ...{ panel: t(SIGN.panel), isolator: t(SIGN.isolator), breaker: t(SIGN.breaker) },
        ...{ fuse: t(SIGN.fuse), rccb: 'RCCB', relay: t(SIGN.relay), surge: t(SIGN.surge) },
        ...{ earth: t(SIGN.earth), meter: t(SIGN.meter), battery: t(SIGN.battery) },
        ...{ optimiser: t(SIGN.optimiser), small: t(SIGN.small), several: t(SIGN.several) },
      },
    },
    facts: {
      ...{ panel: t(FACT.panel), inverter: t(FACT.inverter), plant: t(FACT.plant) },
      names: {
        ...{ make, power: t(FACT.power), openShort, worksCurrent: 'Vmp, Imp' },
        ...{ dcVolts: t(LIST.dcVolts), input: t(LIST.eachInput), ac: t(FACT.ac) },
        ...{ many: t(FACT.many), ratio: t(FACT.ratio), supply: t(FACT.supply) },
        ...{ load: t(FACT.load, { ...say.names }), limit: t(FACT.limit), level: t(FACT.level) },
      },
      watts: (watt, both) => (both ? t(FACT.bothSides, { watt: say.watt(watt) }) : say.watt(watt)),
      ...{ volts: say.volts, amps: say.amps },
      works: (what) => t(FACT.works, what),
      takes: (amps, short) =>
        short === null
          ? say.amps(amps, 1)
          : t(FACT.takes, { amps: say.amps(amps, 1), short: say.amps(short, 1) }),
      gives: (kilowatts, amps) =>
        [kilowatts === null ? null : say.kw(kilowatts), amps === null ? null : say.amps(amps, 1)]
          .filter((each) => each !== null)
          .join(', '),
      times: say.times,
      supply: (of) =>
        of === null
          ? t(FACT.noPhases)
          : t(FACT.phases, { phases: `${of.phases}`, volts: say.volts(of.volts) }),
      ...{ noGrid: t(FACT.noGrid), askLevel: t(FACT.ask) },
    },
    notes: {
      noFuse: (count) => t(NOTE.noFuse, { count }),
      ...{ stops: t(NOTE.stops), lightning: t(NOTE.lightning), inside: t(NOTE.inside) },
      ...{ leak: t(NOTE.leak), dcBox: t(NOTE.dcBox, { ...say.names }) },
      earth: (pits) =>
        pits.length === 1
          ? t(NOTE.earthOne)
          : t(NOTE.earthEach, { pits: pits.map((of) => pit[of]).join('; ') }),
      ...{ load: t(NOTE.load), checked: t(NOTE.checked) },
    },
  };
}
