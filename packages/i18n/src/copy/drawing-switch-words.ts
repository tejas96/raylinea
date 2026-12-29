import type { TranslatedText } from '@raylinea/contracts';
import type { SwitchOffWords } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { drawingBoxNames } from './drawing-box-names';
import type { DrawingFigures } from './drawing-figures';

/** How a person switches the solar off: said once, for the customer's page and for the plan at the main switch. */

const STEP = {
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
  return {
    box: ({ at }) =>
      ({
        ...{ main_board: main(null), board: acdb(null), combiner: combiner(null) },
        ...{ inverter: t(NAME.inverter), dc_box: assembled(names.dcBox), door: t(NAME.isolator) },
        ...{ battery: t(NAME.battery), transformer: t(NAME.transformer) },
      })[at],
    step: ({ at, many: count, unsure }) =>
      ({
        main_board: () => t(STEP.acBox, { count, box: main(null) }),
        board: () => t(STEP.acBox, { count, box: names.acBox }),
        transformer: () => t(STEP.transformer, { count }),
        inverter: () => t(unsure === true ? STEP.inverterUnsure : STEP.inverter, { count }),
        dc_box: () => t(STEP.dcBox, { count, box: names.dcBox }),
        combiner: () => t(STEP.scb, { count }),
        door: () => t(STEP.door, { count }),
        battery: () => t(STEP.battery, { count }),
      })[at](),
    still: (dc) => t(dc ? STEP.still : STEP.small),
  };
}
