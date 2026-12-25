import type { TranslatedText } from '@raylinea/contracts';
import type { LoadCounted } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';

type T = Translator['t'];

/** What the wiring asks of the site's own connection: its meter, and the load on the bill. */
const METER = {
  which: /*i18n*/ { id: 'Which meter is at the house?' },
  one: /*i18n*/ { id: '1-phase' },
  oneWires: /*i18n*/ { id: '2 wires come in' },
  three: /*i18n*/ { id: '3-phase' },
  threeWires: /*i18n*/ { id: '4 wires come in' },
  bill: /*i18n*/ { id: 'It is on the electricity bill. We ask it once.' },
  meterAll: /*i18n*/ { id: 'This changes the customer’s meter for all their designs.' },
  loadAll: /*i18n*/ { id: 'This changes the customer’s load for all their designs.' },
} as const;

/** Why the site's save did not land, and what to do then. */
const NOT_SAVED = {
  host_closed: /*i18n*/ { id: 'This lead is closed. Reopen it to change its designs.' },
  site_changed: /*i18n*/ { id: 'Someone else changed this site just now. Try again.' },
  other: /*i18n*/ { id: 'That did not save. Check the connection and try again.' },
} as const;

/** One phase, and the roof is too big for that (`E07`). */
const PHASES = {
  title: /*i18n*/ { id: 'A 1-phase meter takes less than {kw} here' },
  three: /*i18n*/ { id: 'Change to 3-phase' },
  threeWhy: /*i18n*/ {
    id: '{count, plural, one {The panel stays. The customer asks the power company.} other {All # panels stay. The customer asks the power company.}}',
  },
  off: /*i18n*/ { id: '{count, plural, one {# panel comes off} other {# panels come off}}' },
  offMore: /*i18n*/ {
    id: '{count, plural, one {# more panel comes off} other {# more panels come off}}',
  },
} as const;

/** More than the bill allows (`E08`). */
const LOAD = {
  title: /*i18n*/ { id: 'The bill allows {load}. You have {kw}' },
  ask: /*i18n*/ { id: 'Ask for {kw}' },
  inverter: /*i18n*/ { id: 'Here the company counts the inverter.' },
  panels: /*i18n*/ { id: 'Here the company counts the panels.' },
  both: /*i18n*/ { id: 'Here the company counts the inverter and the panels.' },
  last: /*i18n*/ { id: 'The last panel may go over the limit.' },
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
    /** Where the meter is read. `known`: it is answered already, so another answer is a change of the customer's own. */
    bill: (known: boolean): TranslatedText =>
      known ? assembled(`${t(METER.bill)} ${t(METER.meterAll)}`) : t(METER.bill),
    meterAll: t(METER.meterAll),
    notSaved: (why: keyof typeof NOT_SAVED) => t(NOT_SAVED[why]),
    phases: {
      title: (kw: string) => t(PHASES.title, { kw }),
      three: t(PHASES.three),
      threeWhy: (count: number) => t(PHASES.threeWhy, { count }),
    },
    /** "27 panels come off"; `more`: the offer leaves some off already. */
    off: (count: number, more: boolean) => t(more ? PHASES.offMore : PHASES.off, { count }),
    load: {
      title: (load: string, kw: string) => t(LOAD.title, { load, kw }),
      ask: (kw: string) => t(LOAD.ask, { kw }),
      /**
       * What the company counts, and that the load is the customer's own. `lastPasses`: fewer panels may
       * still add up to a little more than the bill allows.
       */
      counted: (counts: LoadCounted, lastPasses: boolean): TranslatedText => {
        const last = lastPasses && counts !== 'inverter' ? [t(LOAD.last)] : [];
        return assembled([t(COUNTED[counts]), ...last, t(METER.loadAll)].join(' '));
      },
    },
  };
}
