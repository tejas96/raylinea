import type { TranslatedText } from '@raylinea/contracts';
import type { SwitchOffWords } from '@raylinea/domain';
import type { MessageRef, Translator } from '../runtime';
import { assembled } from './assembled';
import { drawingBoxNames } from './drawing-box-names';
import type { DrawingFigures } from './drawing-figures';

/** How a person switches the solar off: said once, for the customer's page, the plan at the main switch and the O&M manual. */

const OFF = {
  acBox: /*i18n*/ {
    id: '{count, plural, one {Switch off the {box} (AC box).} =2 {Switch off both {box}s (AC boxes).} other {Switch off all # {box}s (AC boxes).}}',
  },
  transformer: /*i18n*/ {
    id: '{count, plural, one {Switch off the AC breaker of the big inverter, at the transformer.} =2 {Switch off the AC breakers of both big inverters, at the transformer.} other {Switch off the AC breakers of all # big inverters, at the transformer.}}',
  },
  inverter: /*i18n*/ {
    id: '{count, plural, one {Turn off the switch on the inverter.} other {Turn off the switch on each inverter.}}',
  },
  inverterUnsure: /*i18n*/ {
    id: '{count, plural, one {Turn off the switch on the inverter, if it has one.} other {Turn off the switch on each inverter, if it has one.}}',
  },
  dcBox: /*i18n*/ {
    id: '{count, plural, one {Switch off the {box} (DC box).} =2 {Switch off both {box}s (DC boxes).} other {Switch off all # {box}s (DC boxes).}}',
  },
  scb: /*i18n*/ {
    id: '{count, plural, one {Switch off the SCB, the DC box near the panels.} =2 {Switch off both SCBs, the DC boxes near the panels.} other {Switch off all # SCBs, the DC boxes near the panels.}}',
  },
  door: /*i18n*/ {
    id: '{count, plural, one {Switch off the DC isolator where the solar cable enters the house.} =2 {Switch off both DC isolators where the solar cables enter the house.} other {Switch off all # DC isolators where the solar cables enter the house.}}',
  },
  battery: /*i18n*/ {
    id: '{count, plural, one {Switch off the battery.} other {Switch off each battery.}}',
  },
} as const;

/** The same steps, to switch it on again. */
const ON = {
  acBox: /*i18n*/ {
    id: '{count, plural, one {Switch on the {box} (AC box).} =2 {Switch on both {box}s (AC boxes).} other {Switch on all # {box}s (AC boxes).}}',
  },
  transformer: /*i18n*/ {
    id: '{count, plural, one {Switch on the AC breaker of the big inverter, at the transformer.} =2 {Switch on the AC breakers of both big inverters, at the transformer.} other {Switch on the AC breakers of all # big inverters, at the transformer.}}',
  },
  inverter: /*i18n*/ {
    id: '{count, plural, one {Turn on the switch on the inverter.} other {Turn on the switch on each inverter.}}',
  },
  inverterUnsure: /*i18n*/ {
    id: '{count, plural, one {Turn on the switch on the inverter, if it has one.} other {Turn on the switch on each inverter, if it has one.}}',
  },
  dcBox: /*i18n*/ {
    id: '{count, plural, one {Switch on the {box} (DC box).} =2 {Switch on both {box}s (DC boxes).} other {Switch on all # {box}s (DC boxes).}}',
  },
  scb: /*i18n*/ {
    id: '{count, plural, one {Switch on the SCB, the DC box near the panels.} =2 {Switch on both SCBs, the DC boxes near the panels.} other {Switch on all # SCBs, the DC boxes near the panels.}}',
  },
  door: /*i18n*/ {
    id: '{count, plural, one {Switch on the DC isolator where the solar cable enters the house.} =2 {Switch on both DC isolators where the solar cables enter the house.} other {Switch on all # DC isolators where the solar cables enter the house.}}',
  },
  battery: /*i18n*/ {
    id: '{count, plural, one {Switch on the battery.} other {Switch on each battery.}}',
  },
} as const satisfies Readonly<Record<keyof typeof OFF, MessageRef>>;

const AFTER = {
  still: /*i18n*/ { id: 'The panels still make power in daylight. Do not pull a cable plug.' },
  small: /*i18n*/ { id: 'The small inverters under the panels stop too.' },
} as const;

const NAME = {
  inverter: /*i18n*/ { id: 'Inverter' },
  transformer: /*i18n*/ { id: 'AC breaker' },
  isolator: /*i18n*/ { id: 'DC isolator' },
  battery: /*i18n*/ { id: 'Battery' },
} as const;

type Step = Parameters<SwitchOffWords['step']>[0];

export function drawingSwitchWords(
  t: Translator['t'],
  { names }: DrawingFigures,
): SwitchOffWords & {
  /** The box of a step, as its plate names it. */
  readonly box: (step: Step) => TranslatedText;
} {
  const { acdb, main, combiner } = drawingBoxNames(t, names);
  const stepOf =
    (said: Readonly<Record<keyof typeof OFF, MessageRef>>) =>
    ({ at, many: count, unsure }: Step): TranslatedText =>
      ({
        main_board: () => t(said.acBox, { count, box: main(null) }),
        board: () => t(said.acBox, { count, box: names.acBox }),
        transformer: () => t(said.transformer, { count }),
        inverter: () => t(unsure === true ? said.inverterUnsure : said.inverter, { count }),
        dc_box: () => t(said.dcBox, { count, box: names.dcBox }),
        combiner: () => t(said.scb, { count }),
        door: () => t(said.door, { count }),
        battery: () => t(said.battery, { count }),
      })[at]();
  return {
    box: ({ at }) =>
      ({
        ...{ main_board: main(null), board: acdb(null), combiner: combiner(null) },
        ...{ inverter: t(NAME.inverter), dc_box: assembled(names.dcBox), door: t(NAME.isolator) },
        ...{ battery: t(NAME.battery), transformer: t(NAME.transformer) },
      })[at],
    step: stepOf(OFF),
    stepOn: stepOf(ON),
    still: (dc) => t(dc ? AFTER.still : AFTER.small),
  };
}
