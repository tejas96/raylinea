import type { TranslatedText } from '@raylinea/contracts';
import type { PlatePlace, SignWords, SuppliesSaid, SwitchOffWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { drawingBoxNames } from './drawing-box-names';
import type { DrawingFigures } from './drawing-figures';
import type { drawingSwitchWords } from './drawing-switch-words';
import { listOf } from './list-of';

type T = Translator['t'];

/** The plates and the labels of a site, and the plan that hangs at its main switch. */

const PLATE = {
  down: /*i18n*/ { id: 'Each label as it is made, and how many' },
  label: /*i18n*/ { id: 'Label {nth}' },
  cable: /*i18n*/ { id: 'Solar DC cable' },
  cableSays: /*i18n*/ { id: 'Has power in daylight' },
  cableWhere: /*i18n*/ { id: 'On the conduit, every {metres}' },
  voltsDc: /*i18n*/ { id: 'VOLTS DC' },
  voltsAc: /*i18n*/ { id: 'VOLTS AC' },
  dangerDc: /*i18n*/ { id: 'Danger plate, DC' },
  dangerAc: /*i18n*/ { id: 'Danger plate, AC' },
  on: /*i18n*/ { id: 'On the {things}' },
  inverter: /*i18n*/ { id: 'inverter' },
  wayUp: /*i18n*/ { id: 'way to the panels' },
  breaker: /*i18n*/ { id: 'AC breaker at the transformer' },
  off: /*i18n*/ { id: 'Switch off here' },
  offListed: /*i18n*/ { id: 'Switch off: {box}' },
  stepOf: /*i18n*/ { id: 'Step {nth} of {count}' },
  onCover: /*i18n*/ { id: 'On the cover' },
  atSwitch: /*i18n*/ { id: 'Beside its switch' },
  supplies: /*i18n*/ {
    id: '{count, plural, one {# supply} =2 {Two supplies} =3 {Three supplies} other {# supplies}}',
  },
  board: /*i18n*/ { id: 'House board' },
  mainSwitch: /*i18n*/ { id: 'Beside the main switch' },
  solar: /*i18n*/ { id: 'Solar' },
  battery: /*i18n*/ { id: 'battery' },
  grid: /*i18n*/ { id: 'grid' },
  generator: /*i18n*/ { id: 'generator' },
  onRoof: /*i18n*/ { id: 'Solar on this roof' },
  onLand: /*i18n*/ { id: 'Solar on this land' },
  withBattery: /*i18n*/ { id: '{power}, with a battery' },
  fireCrew: /*i18n*/ { id: 'For the fire crew' },
  gateMeter: /*i18n*/ { id: 'At the gate and at the meter' },
  gate: /*i18n*/ { id: 'At the gate' },
  closed: /*i18n*/ { id: 'Do not open' },
  mc4: /*i18n*/ { id: 'MC4, under load' },
  mc4Says: /*i18n*/ { id: 'Switch off first' },
  mc4Where: /*i18n*/ { id: 'On each MC4 pair' },
  mc4Listed: /*i18n*/ { id: 'Do not open: MC4' },
  count: /*i18n*/ { id: 'Count' },
} as const;

const PLAN = {
  title: /*i18n*/ { id: 'Plan at the main switch' },
  under: /*i18n*/ { id: 'One A4 sheet at true size, for the owner and the fire crew' },
  off: /*i18n*/ { id: 'To switch the solar off' },
  dc: /*i18n*/ {
    id: 'Red lines: the DC cables. They have power in daylight, also when all is off.',
  },
  ownBattery: /*i18n*/ { id: 'The battery still holds power when it is off.' },
  missing: /*i18n*/ { id: 'Not on this plan: {things}.' },
  steps: /*i18n*/ { id: '{count, plural, one {step {numbers}} other {steps {numbers}}}' },
  cables: /*i18n*/ {
    id: '{count, plural, one {# DC cable with no way yet} other {# DC cables with no way yet}}',
  },
  print: /*i18n*/ { id: 'Print the A4 part at 100 %, and cover it with plastic.' },
  beside: /*i18n*/ { id: 'Put it beside the main switch of the house.' },
} as const;

const NOTE = {
  sizes: /*i18n*/ { id: 'Letters 5 mm high or more.' },
  proof: /*i18n*/ { id: 'UV-proof, for 10 years.' },
  plate: /*i18n*/ { id: 'Danger plates: size and colours by {standard}.' },
  addWord: /*i18n*/ { id: 'DANGER in the local language' },
  place: /*i18n*/ {
    id: 'Add the word for danger in the language of the district to each danger plate.',
  },
  askVolts: /*i18n*/ { id: 'The volts are not known. Your engineer writes them on the plate.' },
  askGenerator: /*i18n*/ {
    id: 'If the site has a generator, the plate at the house board says one supply more.',
  },
  notCounted: /*i18n*/ {
    id: '{count, plural, one {The labels of # DC cable with no way yet are not counted.} other {The labels of # DC cables with no way yet are not counted.}}',
  },
  bom: /*i18n*/ {
    id: 'In the BOM the danger plates have a row, and all other labels are one set.',
  },
} as const;

const suppliesOf = (
  t: T,
  { battery, grid, generator }: SuppliesSaid,
): readonly TranslatedText[] => [
  t(PLATE.solar),
  ...(battery ? [t(PLATE.battery)] : []),
  ...(grid ? [t(PLATE.grid)] : []),
  ...(generator === true ? [t(PLATE.generator)] : []),
];

/** Where the plate of a step goes: a box has it on its cover. */
const whereOf = (t: T, { at }: Parameters<SwitchOffWords['step']>[0]): TranslatedText =>
  t(at === 'inverter' || at === 'battery' ? PLATE.atSwitch : PLATE.onCover);

export function drawingSignWords(
  t: T,
  { names, metres }: DrawingFigures,
  { box }: Pick<ReturnType<typeof drawingSwitchWords>, 'box'>,
): SignWords {
  const { main, combiner } = drawingBoxNames(t, names);
  return {
    down: t(PLATE.down),
    label: (nth) => t(PLATE.label, { nth: `${nth}` }),
    cable: (eachM) => ({
      ...{ listed: t(PLATE.cable), name: t(PLATE.cable), says: t(PLATE.cableSays) },
      where: t(PLATE.cableWhere, { metres: metres(eachM) }),
    }),
    volts: { dc: t(PLATE.voltsDc), ac: t(PLATE.voltsAc) },
    dangerName: { dc: t(PLATE.dangerDc), ac: t(PLATE.dangerAc) },
    plateOn: (places) => {
      const all: Readonly<Record<PlatePlace, TranslatedText>> = {
        ...{ dc_box: assembled(names.dcBox), combiner: combiner(null) },
        ...{ inverter: t(PLATE.inverter), way_up: t(PLATE.wayUp) },
        ...{ board: assembled(names.acBox), main_board: main(null) },
        transformer: t(PLATE.breaker),
      };
      return t(PLATE.on, {
        things: listOf(
          t,
          places.map((place) => all[place]),
        ),
      });
    },
    off: (step, nth, count) => ({
      ...{ listed: t(PLATE.offListed, { box: box(step) }), head: t(PLATE.off), name: box(step) },
      ...{ says: t(PLATE.stepOf, { nth: `${nth}`, count: `${count}` }), where: whereOf(t, step) },
    }),
    supplies: (others) => {
      const all = suppliesOf(t, others);
      const head = t(PLATE.supplies, { count: all.length });
      return {
        ...{ listed: head, head, name: t(PLATE.board), says: listOf(t, all) },
        where: t(PLATE.mainSwitch),
      };
    },
    solar: ({ ground, power, battery, meter }) => {
      const head = t(ground ? PLATE.onLand : PLATE.onRoof);
      return {
        ...{ listed: head, head, name: battery ? t(PLATE.withBattery, { power }) : power },
        ...{ says: t(PLATE.fireCrew), where: t(meter ? PLATE.gateMeter : PLATE.gate) },
      };
    },
    connector: {
      ...{ listed: t(PLATE.mc4Listed), head: t(PLATE.closed), name: t(PLATE.mc4) },
      ...{ says: t(PLATE.mc4Says), where: t(PLATE.mc4Where) },
    },
    count: t(PLATE.count),
    plan: {
      ...{ title: t(PLAN.title), under: t(PLAN.under), off: t(PLAN.off) },
      ...{ dc: t(PLAN.dc), ownBattery: t(PLAN.ownBattery) },
      missing: (steps, count) =>
        t(PLAN.missing, {
          things: listOf(t, [
            ...(count === 0 ? [] : [t(PLAN.cables, { count })]),
            ...(steps.length === 0
              ? []
              : [t(PLAN.steps, { count: steps.length, numbers: steps.join(', ') })]),
          ]),
        }),
    },
    notes: {
      ...{ sizes: t(NOTE.sizes), proof: t(NOTE.proof), addWord: t(NOTE.addWord) },
      ...{ place: t(NOTE.place), askVolts: t(NOTE.askVolts), bom: t(NOTE.bom) },
      ...{ print: t(PLAN.print), beside: t(PLAN.beside) },
      askGenerator: t(NOTE.askGenerator),
      plate: (standard) => t(NOTE.plate, { standard }),
      notCounted: (count) => t(NOTE.notCounted, { count }),
    },
  };
}
