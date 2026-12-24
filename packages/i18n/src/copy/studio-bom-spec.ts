import type { TranslatedText } from '@raylinea/contracts';
import type { BomBreaker, BomSpec, CableMetal, SteelCoat } from '@raylinea/domain';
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
  weight: /*i18n*/ { id: '{kg} each. Not checked against wind lift' },
  copper: /*i18n*/ { id: 'Copper' },
  aluminium: /*i18n*/ { id: 'Aluminium' },
  maker: /*i18n*/ { id: 'By {brand}' },
} as const;
const METAL: Readonly<Record<CableMetal, MessageRef>> = {
  copper: SPEC.copper,
  aluminium: SPEC.aluminium,
};
const COAT: Readonly<Record<SteelCoat, string>> = { hot_dip: 'HDG', zam: 'ZAM' };

/** How the BOM gets its figures: in the reader's own format, each with its unit, which is never translated. */
export interface BomFigures {
  readonly number: (value: number) => string;
  readonly of: (
    value: number,
    unit: 'W' | 'V' | 'A' | 'mA' | 'kW' | 'kWh' | 'kg' | 'm',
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
  bar: (t, { uses, grade, coat, barM, kg }, say, steel) => [
    ...uses.map((part) => steel.parts.part(part)),
    grade,
    known(coat, (each) => COAT[each]),
    t(SPEC.bars, { bar: say.of(barM, 'm', 1), kg: say.of(kg, 'kg') }),
  ],
  cable: (t, { metal, xlpe }) => [t(METAL[metal]), xlpe ? 'XLPE' : null],
  dcdb: (t, { isolators, surge, fuseA }, say) => [
    t(SPEC.isolators, { count: isolators }),
    `SPD Type ${surge}`,
    known(fuseA, (each) => t(SPEC.fuse, { amps: say.of(each, 'A') })),
  ],
  combiner: (t, { strings, switchA }, say) => [
    t(SPEC.strings, { count: strings }),
    known(switchA, (each) => t(SPEC.switch, { amps: say.of(each, 'A') })),
  ],
  acdb: (t, { breakers, out, leakMa, surge }, say) => [
    ...breakers.map((each) => breakerSaid(each, say)),
    known(out, (each) => t(SPEC.out, { breaker: breakerSaid(each, say) })),
    known(leakMa, (each) => `RCCB ${say.of(each, 'mA')}`),
    `SPD Type ${surge}`,
  ],
  switch: (t, { amps, poles }, say) => [
    known(amps, (each) => say.of(each, 'A')),
    t(SPEC.poles, { poles }),
  ],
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
