import type { ElectricWords, LinePart, MadePart } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { drawingBoxNames } from './drawing-box-names';
import type { DrawingFigures } from './drawing-figures';
import { SPD_TYPE } from './studio-bom-spec';
import { BREAKER_NAME } from './studio-wiring-figures';

type T = Translator['t'];

/** The words on the single line diagram, and what is written on each part of it. */

const LINE = {
  down: /*i18n*/ { id: 'Power goes down the page' },
  strings: /*i18n*/ { id: '{count, plural, one {String {numbers}} other {Strings {numbers}}}' },
  lines: /*i18n*/ { id: '{count, plural, one {Line {numbers}} other {Lines {numbers}}}' },
  panels: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  panelsMany: /*i18n*/ { id: '{strings, number} × {each} panels' },
  input: /*i18n*/ { id: 'Input {number}' },
  inverters: /*i18n*/ {
    id: '{count, plural, one {Inverter {numbers}} other {Inverters {numbers}}}',
  },
  netMeter: /*i18n*/ { id: 'Net meter' },
  grid: /*i18n*/ { id: 'Grid' },
  gridVolts: /*i18n*/ { id: 'Grid, {volts}' },
  house: /*i18n*/ { id: 'House board' },
  diesel: /*i18n*/ { id: 'Generator' },
  internet: /*i18n*/ { id: 'Internet, for the app' },
  highVoltage: /*i18n*/ { id: 'High-voltage side: your engineer draws it' },
} as const;

const PART = {
  dcSurge: /*i18n*/ { id: 'DC SPD' },
  combiner: /*i18n*/ { id: 'Combiner box (SCB)' },
  fuse: /*i18n*/ { id: 'String fuse' },
  dcIsolator: /*i18n*/ { id: 'DC isolator' },
  doorIsolator: /*i18n*/ { id: 'DC isolator at the house' },
  optimiser: /*i18n*/ { id: 'Optimiser' },
  small: /*i18n*/ { id: 'Small inverter' },
  battery: /*i18n*/ { id: 'Battery' },
  batteryFuse: /*i18n*/ { id: 'Battery fuse' },
  inverter: /*i18n*/ { id: 'Inverter' },
  acIsolator: /*i18n*/ { id: 'AC isolator' },
  acSurge: /*i18n*/ { id: 'AC SPD' },
  breaker: /*i18n*/ { id: 'Breaker' },
  main: /*i18n*/ { id: 'Main {breaker}' },
  mainUnknown: /*i18n*/ { id: 'Main breaker' },
  relay: /*i18n*/ { id: 'Earth leakage relay' },
  many: /*i18n*/ { id: '{name}, {count, number} nos' },
} as const;

const RATING = {
  volts: /*i18n*/ { id: '{type}, {volts} DC or more' },
  strings: /*i18n*/ { id: '{count, plural, one {# string} other {# strings}}' },
  isolator: /*i18n*/ { id: '{amps} isolator' },
  poles: /*i18n*/ { id: '{poles}-pole' },
  eachString: /*i18n*/ { id: '2 poles a string' },
  voltsAmps: /*i18n*/ { id: '{volts} DC, {amps} or more' },
  inputs: /*i18n*/ { id: '{count, plural, one {# input} other {# inputs}}' },
  engineer: /*i18n*/ { id: 'Your engineer chooses it' },
  rccb: /*i18n*/ { id: 'Where the inverter has none inside' },
  relay: /*i18n*/ { id: 'Your engineer sets it' },
  reads: /*i18n*/ { id: 'Reads the power at the meter' },
  counts: /*i18n*/ { id: 'Counts in and out, by the {powerCompany}' },
} as const;

type Is<Kind extends LinePart['is']> = Extract<LinePart, { readonly is: Kind }>;
type Said = readonly [name: string, rating: readonly (string | null)[]];

/** What each part is called, and what is written on it. */
function partWords(t: T, say: DrawingFigures, caseOf: ElectricWords['line']['case']) {
  const engineer = t(RATING.engineer);
  const amps = (value: number | null) => (value === null ? engineer : say.amps(value));
  const size = (of: { readonly amps: number | null; readonly poles: number } | null) =>
    of === null
      ? [engineer]
      : [of.amps === null ? engineer : say.amps(of.amps), t(RATING.poles, { poles: of.poles })];
  const maybe = (value: number | null, said: (value: number) => string) =>
    value === null ? null : said(value);
  const isolator = ({ volts, amps: most }: Is<'dc_isolator' | 'door_isolator'>) => [
    t(RATING.eachString),
    volts === null || most === null
      ? engineer
      : t(RATING.voltsAmps, {
          volts: say.volts(Math.ceil(volts)),
          amps: say.amps(Math.ceil(most)),
        }),
  ];
  const surge = (type: Is<'ac_surge'>['surge']) => SPD_TYPE[type];
  const said: { readonly [Kind in LinePart['is']]: (part: Is<Kind>) => Said } = {
    dc_surge: ({ surge: type, volts }) => [
      t(PART.dcSurge),
      [
        volts === null
          ? surge(type)
          : t(RATING.volts, { type: surge(type), volts: say.volts(Math.ceil(volts)) }),
      ],
    ],
    combiner: ({ strings, switchA, surge: type }) => [
      t(PART.combiner),
      [
        t(RATING.strings, { count: strings }),
        switchA === null ? engineer : t(RATING.isolator, { amps: say.amps(switchA) }),
        `SPD ${surge(type)}`,
      ],
    ],
    fuse: (part) => [t(PART.fuse), [amps(part.amps)]],
    dc_isolator: (part) => [t(PART.dcIsolator), isolator(part)],
    door_isolator: (part) => [t(PART.doorIsolator), isolator(part)],
    optimiser: ({ name, watt }) => [t(PART.optimiser), [name, maybe(watt, say.watt)]],
    small: ({ name, watt }) => [t(PART.small), [name, maybe(watt, say.watt)]],
    battery: ({ name, kwh, kw }) => [
      t(PART.battery),
      [name, maybe(kwh, say.kwhTenths), maybe(kw, say.kw)],
    ],
    battery_fuse: (part) => [t(PART.batteryFuse), [amps(part.amps)]],
    inverter: ({ name, kw, amps: most, inputs }) => [
      t(PART.inverter),
      [
        ...[name, maybe(kw, say.kw), maybe(most, (each) => say.amps(each, 1))],
        inputs === 0 ? null : t(RATING.inputs, { count: inputs }),
      ],
    ],
    ac_isolator: (part) => [t(PART.acIsolator), size(part.size)],
    ac_surge: (part) => [t(PART.acSurge), [surge(part.surge)]],
    breaker: ({ main, size: of }) => {
      if (of === null) return [t(main ? PART.mainUnknown : PART.breaker), size(of)];
      const breaker = BREAKER_NAME[of.kind];
      return [main ? t(PART.main, { breaker }) : breaker, size(of)];
    },
    leak: ({ guard }) =>
      guard === 'rccb' ? ['RCCB', [t(RATING.rccb)]] : [t(PART.relay), [t(RATING.relay)]],
    case: ({ kind, size: of }) => [
      caseOf(kind),
      kind === 'controller' ? [t(RATING.reads)] : size(of),
    ],
    net_meter: () => [t(LINE.netMeter), [t(RATING.counts, { ...say.names })]],
  };
  // Each kind of part has its own words: the part and its words are of one kind.
  return <Kind extends LinePart['is']>(part: Is<Kind>): Said => said[part.is as Kind](part);
}

/** What a thing gives or holds, by the first of its facts that is known. */
function powerSaid(part: MadePart, say: DrawingFigures): string {
  if (part.is === 'small') return part.watt === null ? '' : say.watt(part.watt);
  if (part.is === 'battery' && part.kwh !== null) return say.kwhTenths(part.kwh);
  if (part.kw !== null) return say.kw(part.kw);
  return part.is === 'inverter' && part.amps !== null ? say.amps(part.amps, 1) : '';
}

const joined = (facts: readonly (string | null)[]): string =>
  facts.filter((each) => each !== null).join(', ');

/** What stands on the diagram. */
export function drawingLineWords(
  t: T,
  say: DrawingFigures,
  caseOf: ElectricWords['line']['case'],
): Pick<ElectricWords, 'line'> & { readonly part: ElectricWords['lists']['part'] } {
  const partOf = partWords(t, say, caseOf);
  const names = drawingBoxNames(t, say.names);
  return {
    part: (part, many) => {
      const [name, rating] = partOf(part);
      return [many === 1 ? name : t(PART.many, { name, count: many }), joined(rating)];
    },
    line: {
      down: t(LINE.down),
      strings: (numbers, count) => t(LINE.strings, { numbers, count }),
      lines: (numbers, count) => t(LINE.lines, { numbers, count }),
      panels: (strings, [least, most]) => {
        if (strings === 1) return t(LINE.panels, { count: most });
        const each = least === most ? `${least}` : `${least}–${most}`;
        return t(LINE.panelsMany, { strings, each });
      },
      input: (number) => t(LINE.input, { number: `${number}` }),
      inverters: (numbers, count) => t(LINE.inverters, { numbers, count }),
      dcBox: assembled(say.names.dcBox),
      ...{ combiners: names.combiner, acBox: names.acdb, mainBox: names.main },
      made: (part) => [part.name, powerSaid(part, say)],
      beside: (part) => {
        const [name, [rating]] = partOf(part);
        return part.is === 'breaker' && part.size !== null
          ? `${BREAKER_NAME[part.size.kind]} ${rating ?? ''}`
          : part.is === 'ac_isolator'
            ? part.size === null
              ? ''
              : (rating ?? '')
            : name;
      },
      case: caseOf,
      netMeter: t(LINE.netMeter),
      grid: (volts) =>
        volts === null ? t(LINE.grid) : t(LINE.gridVolts, { volts: say.volts(volts) }),
      ...{ house: t(LINE.house), diesel: t(LINE.diesel), internet: t(LINE.internet) },
      highVoltage: t(LINE.highVoltage),
    },
  };
}
