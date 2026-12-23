import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { sentencesOf } from './list-of';

type T = Translator['t'];

/** A battery beside an inverter (`T-M05-006`, `E11`, `E33`, `E42`): what still runs when the power goes. */
const BATTERY = {
  open: /*i18n*/ { id: 'Battery' },
  title: /*i18n*/ { id: 'Light when the power goes' },
  titleOf: /*i18n*/ { id: 'Light when the power goes: inverter {nth}' },
  none: /*i18n*/ { id: 'No battery' },
  dark: /*i18n*/ { id: 'The house goes dark in a power cut' },
  hours: /*i18n*/ {
    id: '{count, plural, one {Lights, fans, fridge (1 kW): about # hour} other {Lights, fans, fridge (1 kW): about # hours}}',
  },
  same: /*i18n*/ {
    id: '{count, plural, one {The same, about # hour} other {The same, about # hours}}',
  },
  most: /*i18n*/ { id: '{kw} at most' },
  onePhase: /*i18n*/ { id: 'One phase of the house has light' },
  noBackup: /*i18n*/ { id: 'It saves power for the night. In a power cut the house is dark' },
  noBackupAlone: /*i18n*/ { id: 'It cannot run the house by itself' },
  noSize: /*i18n*/ { id: 'Its datasheet does not say how much it holds' },
  needs: /*i18n*/ { id: 'It needs another inverter' },
  refused: /*i18n*/ { id: 'It does not work here' },
  stays: /*i18n*/ { id: 'Your {kw} inverter stays.' },
  sunOff: /*i18n*/ { id: 'In a power cut it is off.' },
  offAlone: /*i18n*/ { id: 'It is too big for this battery: it stays off.' },
  smallStay: /*i18n*/ { id: 'Your small inverters stay.' },
  smallOff: /*i18n*/ { id: 'In a power cut they are off.' },
  smallOffAlone: /*i18n*/ { id: 'They are too big for this battery: they stay off.' },
  brings: /*i18n*/ { id: 'A backup switch comes with the battery.' },
  add: /*i18n*/ { id: 'Add {kwh}' },
  change: /*i18n*/ { id: 'Use {kwh}' },
  addPlain: /*i18n*/ { id: 'Add the battery' },
  changePlain: /*i18n*/ { id: 'Use this battery' },
  take: /*i18n*/ { id: 'Take the battery away' },
  all: /*i18n*/ { id: 'All batteries' },
  noRoom: /*i18n*/ { id: 'There is no free place for it near the inverter' },
  noneFits: /*i18n*/ { id: 'No battery of your catalog works here' },
  failed: /*i18n*/ { id: 'We could not work out the battery' },
  failedWhy: /*i18n*/ { id: 'Your wiring is as it was. Check the connection and try again.' },
} as const;

const HYBRID = {
  title: /*i18n*/ { id: 'This battery needs another inverter' },
  size: /*i18n*/ { id: '{kw} hybrid' },
  holds: /*i18n*/ { id: 'It holds the battery. In a power cut you get {kw}' },
  holdsDark: /*i18n*/ { id: 'It holds the battery' },
  other: /*i18n*/ { id: 'Another battery' },
  otherWhy: /*i18n*/ { id: 'One that works with your {kw} inverter' },
  stay: /*i18n*/ {
    id: '{panels, plural, one {# panel stays} other {# panels stay}} on {strings, plural, one {# string} other {# strings}}.',
  },
  takes: /*i18n*/ {
    id: '{panels, plural, one {It gets # panel} other {It gets # panels}} on {strings, plural, one {# string} other {# strings}}.',
  },
  shares: /*i18n*/ {
    id: '{panels, plural, one {It gets # panel} other {It gets # panels}} on {strings, plural, one {# string} other {# strings}}, and the strings of the other inverters change.',
  },
  goes: /*i18n*/ { id: 'It takes the place of your {kw} inverter' },
  refused: /*i18n*/ { id: 'Your panels do not fit on this inverter.' },
  use: /*i18n*/ { id: 'Use the hybrid' },
} as const;

/** No meter: a battery holds the house up. */
const ALONE = {
  noMeter: /*i18n*/ { id: 'No meter here' },
  title: /*i18n*/ { id: 'No meter: a battery runs the house' },
  runs: /*i18n*/ { id: 'A battery runs the house' },
  dark: /*i18n*/ { id: 'The house is dark at night' },
  hint: /*i18n*/ { id: '{inverter}: {panels} on {strings}.' },
  back: /*i18n*/ { id: 'There is a meter' },
  none: /*i18n*/ { id: 'Nothing in your catalog works without a meter' },
  noneWhy: /*i18n*/ { id: 'It needs a hybrid or off-grid inverter, and a battery that fits it.' },
} as const;

export interface BackupSaid {
  readonly hours: number;
  readonly onePhase: boolean;
}

/** What stays beside a battery: an inverter by its kW, or small ones; `null` where its datasheet has no kW. */
type BatteryStays = { readonly kw: string } | 'small' | null;

/** What the new inverter carries. */
export interface HybridTakes {
  readonly panels: number;
  readonly strings: number;
  readonly keeps: boolean;
  readonly beside: boolean;
}

export function studioWiringBatteryWords(t: T) {
  /** What still runs: the first tile names it, the next says "the same"; `most`: the kW it gives, off the grid. */
  const runs = (
    { hours, onePhase }: BackupSaid,
    same: boolean,
    most: string | null,
  ): TranslatedText => {
    const first = t(same ? BATTERY.same : BATTERY.hours, { count: hours });
    const light = onePhase ? sentencesOf(t, first, t(BATTERY.onePhase)) : first;
    return most === null ? light : sentencesOf(t, light, t(BATTERY.most, { kw: most }));
  };
  return {
    open: t(BATTERY.open),
    title: (nth: number | null) => (nth === null ? t(BATTERY.title) : t(BATTERY.titleOf, { nth })),
    none: t(BATTERY.none),
    dark: t(BATTERY.dark),
    runs,
    /** `alone`: no line comes to the house. */
    noBackup: (alone: boolean) => t(alone ? BATTERY.noBackupAlone : BATTERY.noBackup),
    noSize: t(BATTERY.noSize),
    needs: t(BATTERY.needs),
    refused: t(BATTERY.refused),
    /** "Your 20 kW inverter stays. In a power cut it is off. A backup switch comes with the battery." */
    hint: (
      stays: BatteryStays,
      { sunOff, brings, alone }: Readonly<Record<'sunOff' | 'brings' | 'alone', boolean>>,
    ): TranslatedText => {
      const small = stays === 'small';
      const beside = small ? [t(BATTERY.smallStay)] : stays && [t(BATTERY.stays, { kw: stays.kw })];
      const [one, many] = alone
        ? [BATTERY.offAlone, BATTERY.smallOffAlone]
        : [BATTERY.sunOff, BATTERY.smallOff];
      const off = sunOff && beside !== null ? [t(small ? many : one)] : [];
      return assembled(
        [...(beside ?? []), ...off, ...(brings ? [t(BATTERY.brings)] : [])].join(' '),
      );
    },
    add: (kwh: string | null) => (kwh === null ? t(BATTERY.addPlain) : t(BATTERY.add, { kwh })),
    change: (kwh: string | null) =>
      kwh === null ? t(BATTERY.changePlain) : t(BATTERY.change, { kwh }),
    take: t(BATTERY.take),
    all: t(BATTERY.all),
    noRoom: t(BATTERY.noRoom),
    noneFits: t(BATTERY.noneFits),
    failed: t(BATTERY.failed),
    failedWhy: t(BATTERY.failedWhy),
    hybrid: {
      title: t(HYBRID.title),
      size: (kw: string) => t(HYBRID.size, { kw }),
      holds: (kw: string | null) => (kw === null ? t(HYBRID.holdsDark) : t(HYBRID.holds, { kw })),
      other: t(HYBRID.other),
      otherWhy: (kw: string) => t(HYBRID.otherWhy, { kw }),
      /** `kw`: the inverter that goes; `keeps`: its panels stay as they are, else others may change too. */
      stay: (
        { panels, strings, keeps, beside }: HybridTakes,
        kw: string | null,
      ): TranslatedText => {
        const line = keeps ? HYBRID.stay : beside ? HYBRID.shares : HYBRID.takes;
        const stay = t(line, { panels, strings });
        return kw === null ? stay : sentencesOf(t, t(HYBRID.goes, { kw }), stay);
      },
      refused: t(HYBRID.refused),
      use: t(HYBRID.use),
    },
    alone: {
      noMeter: t(ALONE.noMeter),
      title: t(ALONE.title),
      runs: t(ALONE.runs),
      dark: t(ALONE.dark),
      hint: (inverter: string, panels: string, strings: string) =>
        t(ALONE.hint, { inverter, panels, strings }),
      back: t(ALONE.back),
      none: t(ALONE.none),
      noneWhy: t(ALONE.noneWhy),
    },
  };
}
