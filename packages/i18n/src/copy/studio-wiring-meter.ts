import type { LoadCounted } from '@raylinea/domain';
import type { Translator } from '../runtime';

type T = Translator['t'];

/** What the wiring asks of the site's own connection (`T-M05-006`): its meter, and the load on the bill. */
const METER = {
  which: /*i18n*/ { id: 'Which meter is at the house?' },
  one: /*i18n*/ { id: '1-phase' },
  oneWires: /*i18n*/ { id: '2 wires come in' },
  three: /*i18n*/ { id: '3-phase' },
  threeWires: /*i18n*/ { id: '4 wires come in' },
  bill: /*i18n*/ { id: 'It is on the electricity bill. We ask it once.' },
  notSaved: /*i18n*/ { id: 'That did not save. Check the connection and try again.' },
} as const;

/** One phase, and the roof is too big for that (`E07`). */
const PHASES = {
  title: /*i18n*/ { id: 'A 1-phase meter takes up to {kw} here' },
  three: /*i18n*/ { id: 'Change to 3-phase' },
  threeWhy: /*i18n*/ {
    id: '{count, plural, one {The panel stays. The customer asks the power company.} other {All # panels stay. The customer asks the power company.}}',
  },
  off: /*i18n*/ { id: '{count, plural, one {# panel comes off} other {# panels come off}}' },
} as const;

/** More than the bill allows (`E08`). */
const LOAD = {
  title: /*i18n*/ { id: 'The bill allows {load}. You have {kw}' },
  ask: /*i18n*/ { id: 'Ask for {kw}' },
  inverter: /*i18n*/ { id: 'Here the company counts the inverter.' },
  panels: /*i18n*/ { id: 'Here the company counts the panels.' },
  both: /*i18n*/ { id: 'Here the company counts the inverter and the panels.' },
} as const;

const COUNTED: Readonly<Record<LoadCounted, { id: string }>> = {
  inverter: LOAD.inverter,
  panels: LOAD.panels,
  both: LOAD.both,
};

export function studioWiringMeterWords(t: T) {
  return {
    which: t(METER.which),
    one: t(METER.one),
    oneWires: t(METER.oneWires),
    three: t(METER.three),
    threeWires: t(METER.threeWires),
    bill: t(METER.bill),
    notSaved: t(METER.notSaved),
    phases: {
      title: (kw: string) => t(PHASES.title, { kw }),
      three: t(PHASES.three),
      threeWhy: (count: number) => t(PHASES.threeWhy, { count }),
    },
    /** "27 panels come off". */
    off: (count: number) => t(PHASES.off, { count }),
    load: {
      title: (load: string, kw: string) => t(LOAD.title, { load, kw }),
      ask: (kw: string) => t(LOAD.ask, { kw }),
      counted: (counts: LoadCounted) => t(COUNTED[counts]),
    },
  };
}
