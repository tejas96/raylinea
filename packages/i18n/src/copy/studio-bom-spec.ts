import type { TranslatedText } from '@raylinea/contracts';
import type {
  BomBreaker,
  BomSpec,
  CableMetal,
  LeakGuard,
  SteelCoat,
  SurgeAsked,
} from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';
import type { StudioSteelWords } from './studio-steel';
import { BREAKER_NAME, type MarketNames } from './studio-wiring-figures';

type T = Translator['t'];

/** The facts under a name in the BOM: what is written on the thing itself, so a buyer can compare two of them. */

const SPEC = {
  bifacial: /*i18n*/ { id: '{watt} bifacial' },
  volts: /*i18n*/ { id: 'Voc {volts}' },
  amps: /*i18n*/ { id: 'Isc {amps}' },
  phases: /*i18n*/ { id: '{phases}-phase' },
  acAmps: /*i18n*/ { id: '{amps} AC' },
  /** Of a small inverter or an optimiser. */
  onPanels: /*i18n*/ {
    id: '{count, plural, one {For # panel} other {For # panels}}',
  },
  bars: /*i18n*/ { id: '{bar} bars, {kg}' },
  isolators: /*i18n*/ { id: '{count, plural, one {# isolator} other {# isolators}}' },
  fuse: /*i18n*/ { id: 'string fuses {amps}' },
  strings: /*i18n*/ { id: '{count, plural, one {# string} other {# strings}}' },
  switch: /*i18n*/ { id: '{amps} isolator' },
  out: /*i18n*/ { id: 'main {breaker}' },
  poles: /*i18n*/ { id: '{poles}-pole' },
  rccb: /*i18n*/ { id: 'RCCB if the inverter has none inside (size: its manual)' },
  relay: /*i18n*/ { id: 'earth leakage relay (an engineer sets it)' },
  weight: /*i18n*/ { id: '{kg} each. Not checked against wind lift' },
  bag: /*i18n*/ { id: '{kg} bag, under each block' },
  copper: /*i18n*/ { id: 'Copper' },
  aluminium: /*i18n*/ { id: 'Aluminium' },
  maker: /*i18n*/ { id: 'By {brand}' },
  atPanels: /*i18n*/ { id: 'at the panels' },
  atInverter: /*i18n*/ { id: 'beside the inverter' },
  atMeter: /*i18n*/ { id: 'at the meter' },
} as const;
const METAL: Readonly<Record<CableMetal, MessageRef>> = {
  copper: SPEC.copper,
  aluminium: SPEC.aluminium,
};
/** As the trade writes them on the box. */
export const SPD_TYPE: Readonly<Record<SurgeAsked, string>> = {
  type_1_2: 'Type 1+2',
  type_2: 'Type 2',
};
const spdSaid = (surge: SurgeAsked): string => `SPD ${SPD_TYPE[surge]}`;
const SURGE_AT = {
  panels: SPEC.atPanels,
  inverter: SPEC.atInverter,
  meter: SPEC.atMeter,
} as const;
const LEAK: Readonly<Record<LeakGuard, MessageRef>> = { rccb: SPEC.rccb, relay: SPEC.relay };
const COAT: Readonly<Record<SteelCoat, string>> = { hot_dip: 'HDG', zam: 'ZAM' };

/** How the BOM gets its figures: in the reader's own format, each with its unit, which is never translated. */
export interface BomFigures {
  readonly number: (value: number) => string;
  readonly of: (
    value: number,
    unit: 'W' | 'V' | 'A' | 'kW' | 'kWh' | 'kg' | 'm',
    digits?: number,
  ) => string;
  readonly names: MarketNames;
}

/** "MCB 40 A 4P", "2 × MCB 40 A 4P". */
const breakerSaid = ({ count, kind, amps, poles }: BomBreaker, say: BomFigures): string => {
  const one = `${BREAKER_NAME[kind]} ${say.of(amps, 'A')} ${poles}P`;
  return count > 1 ? `${say.number(count)} × ${one}` : one;
};

type SpecOf<Kind extends BomSpec['kind']> = Extract<BomSpec, { readonly kind: Kind }>;
type Facts = readonly (string | null)[];
/** A fact with its figure; `null` where it is not known, so the line leaves it out. */
const known = <V>(value: V | null, said: (value: V) => string): string | null =>
  value === null ? null : said(value);

/** A name after the first one of a list: its first letter small, but for one that is all capitals. */
const inList = (name: string): string =>
  /^\p{Lu}\p{Ll}/u.test(name) ? name.charAt(0).toLowerCase() + name.slice(1) : name;

const FACTS: {
  readonly [Kind in BomSpec['kind']]: (
    t: T,
    spec: SpecOf<Kind>,
    say: BomFigures,
    steel: StudioSteelWords,
  ) => Facts;
} = {
  size: (_, { size }) => [size],
  maker: (t, { brand }) => [t(SPEC.maker, { brand })],
  panel: (t, { watt, bifacial, lengthMm, widthMm, vocV, iscA }, say) => [
    known(watt, (each) => {
      const power = say.of(each, 'W');
      return bifacial ? t(SPEC.bifacial, { watt: power }) : power;
    }),
    // A length on a datasheet is written to the millimetre.
    lengthMm === null || widthMm === null
      ? null
      : `${say.number(lengthMm / 1000)} × ${say.of(widthMm / 1000, 'm', 3)}`,
    known(vocV, (each) => t(SPEC.volts, { volts: say.of(each, 'V', 1) })),
    known(iscA, (each) => t(SPEC.amps, { amps: say.of(each, 'A', 1) })),
  ],
  inverter: (t, { acKw, phases, mppts, ip, maxAcA }, say) => [
    known(acKw, (each) => say.of(each, 'kW', 1)),
    known(phases, (each) => t(SPEC.phases, { phases: each })),
    known(mppts, (each) => `${say.number(each)} MPPT`),
    known(ip, (each) => `IP${each}`),
    known(maxAcA, (each) => t(SPEC.acAmps, { amps: say.of(each, 'A', 1) })),
  ],
  small: (t, { acW, panels }, say) => [
    known(acW, (each) => say.of(each, 'W')),
    t(SPEC.onPanels, { count: panels }),
  ],
  optimiser: (t, { inputW, panels }, say) => [
    known(inputW, (each) => say.of(each, 'W')),
    t(SPEC.onPanels, { count: panels }),
  ],
  battery: (_, { kwh, kw }, say) => [
    known(kwh, (each) => say.of(each, 'kWh', 1)),
    known(kw, (each) => say.of(each, 'kW', 1)),
  ],
  bar: (t, { uses, section, coat, barM, kg }, say, steel) => [
    ...uses.map((part, at) => (at === 0 ? steel.parts.part(part) : inList(steel.parts.part(part)))),
    section.grade,
    known(coat, (each) => COAT[each]),
    t(SPEC.bars, { bar: say.of(barM, 'm', 1), kg: say.of(kg, 'kg', 0) }),
  ],
  cable: (t, { metal, xlpe }) => [t(METAL[metal]), xlpe ? 'XLPE' : null],
  dcdb: (t, { isolators, surge, fuseA }, say) => [
    known(isolators, (count) => t(SPEC.isolators, { count })),
    spdSaid(surge),
    known(fuseA, (each) => t(SPEC.fuse, { amps: say.of(each, 'A') })),
  ],
  combiner: (t, { strings, surge, switchA }, say) => [
    t(SPEC.strings, { count: strings }),
    spdSaid(surge),
    known(switchA, (each) => t(SPEC.switch, { amps: say.of(each, 'A') })),
  ],
  acdb: (t, { breakers, out, leak, surge }, say) => [
    ...breakers.map((each) => breakerSaid(each, say)),
    known(out, (each) => t(SPEC.out, { breaker: breakerSaid(each, say) })),
    known(leak, (each) => t(LEAK[each])),
    spdSaid(surge),
  ],
  switch: (t, { amps, poles }, say) => [
    known(amps, (each) => say.of(each, 'A')),
    t(SPEC.poles, { poles }),
  ],
  surge: (t, { surge, at }) => [SPD_TYPE[surge], t(SURGE_AT[at])],
  bag: (t, { kg }, say) => [t(SPEC.bag, { kg: say.of(kg, 'kg') })],
  weight: (t, { kgEach }, say) => [t(SPEC.weight, { kg: say.of(kgEach, 'kg') })],
};

/** The facts of a line that are known, one after another. */
export function bomSpecSaid<Kind extends BomSpec['kind']>(
  t: T,
  spec: SpecOf<Kind>,
  say: BomFigures,
  steel: StudioSteelWords,
): TranslatedText {
  // Each kind of spec has its own reader: the spec and its reader are of one kind.
  const facts = FACTS[spec.kind as Kind](t, spec, say, steel);
  return assembled(facts.filter((each) => each !== null).join(', '));
}
