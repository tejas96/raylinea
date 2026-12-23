import type { TranslatedText } from '@raylinea/contracts';
import type { WiringAir, WiringCheck } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import type { WiringFigures } from './studio-wiring-figures';

type T = Translator['t'];

/** *Checks* (`T-M05-006`): what is only guessed, what nobody told, and what a place asks of the people who build it. */
const FROM = {
  station: /*i18n*/ { id: 'Weather station, {km} away' },
  far: /*i18n*/ { id: 'Our guess. The nearest weather station is {km} away' },
  guess: /*i18n*/ { id: 'Our guess. No weather station is near' },
  typed: /*i18n*/ { id: 'You typed it' },
  measured: /*i18n*/ { id: 'It measured {temperature}' },
  height: /*i18n*/ { id: 'How high it stands is not known' },
} as const;

/** Where the air is from: with what a lower station measured itself, or that its height is not known. */
export function airFrom(
  t: T,
  { coldC, from, station }: WiringAir,
  say: WiringFigures,
): TranslatedText {
  if (from === 'typed') return t(FROM.typed);
  if (station === null) return t(FROM.guess);
  const place = t(from === 'station' ? FROM.station : FROM.far, { km: say.km(station.km) });
  if (station.higherM === null) return assembled(`${place} · ${t(FROM.height)}`);
  const measured = say.celsius(station.lowC);
  return measured === say.celsius(coldC)
    ? place
    : assembled(`${place} · ${t(FROM.measured, { temperature: measured })}`);
}

const NOTE = {
  load: /*i18n*/ { id: 'The load on the bill is not known' },
  loadWhy: /*i18n*/ { id: 'We cannot check it. Look at the power bill' },
  meter1: /*i18n*/ { id: 'The meter is 1-phase' },
  meter3: /*i18n*/ { id: 'The meter is 3-phase' },
  told: /*i18n*/ { id: 'As told for this site' },
  phases: /*i18n*/ { id: '1-phase or 3-phase is not known' },
  phasesWhy: /*i18n*/ { id: 'Look at the meter, then tell us here' },
  noRule: /*i18n*/ { id: 'We know no volt limit for this country' },
  noRuleWhy: /*i18n*/ { id: 'We use what the inverter and the panels take. Ask your engineer' },
  heat: /*i18n*/ { id: 'Panel in the heat: we guess {percent} a degree' },
  volts: /*i18n*/ { id: 'Panel: we guess {volts} V at most' },
  sheet: /*i18n*/ { id: 'Its datasheet does not say it' },
  bridge: /*i18n*/ {
    id: '{count, plural, one {# cable goes over a walkway} other {# cables go over a walkway}}',
  },
  bridgeWhy: /*i18n*/ { id: 'Put a small bridge over it, so nobody trips' },
  ground: /*i18n*/ { id: 'On the ground: 50 cm above the highest water' },
  groundWhy: /*i18n*/ {
    id: 'Armoured cable, 60 cm deep, warning tape over it, 30 cm from other cables',
  },
} as const;

type NoteOf<Kind extends WiringCheck['kind']> = WiringCheck & { readonly kind: Kind };
interface Note {
  readonly title: TranslatedText;
  readonly line: TranslatedText;
}

/** The lines of these kinds, each in two: what it is, and what follows from it. */
export const CHECK_NOTES = {
  no_load: (t: T): Note => ({ title: t(NOTE.load), line: t(NOTE.loadWhy) }),
  phases: (t: T, { phases }: NoteOf<'phases'>): Note =>
    phases === null
      ? { title: t(NOTE.phases), line: t(NOTE.phasesWhy) }
      : { title: t(phases === 1 ? NOTE.meter1 : NOTE.meter3), line: t(NOTE.told) },
  no_rule: (t: T): Note => ({ title: t(NOTE.noRule), line: t(NOTE.noRuleWhy) }),
  panel_guess: (t: T, { of, value }: NoteOf<'panel_guess'>, say: WiringFigures): Note => ({
    title:
      of === 'heat'
        ? t(NOTE.heat, { percent: say.percent(value) })
        : t(NOTE.volts, { volts: say.number(value) }),
    line: t(NOTE.sheet),
  }),
  bridge: (t: T, { count }: NoteOf<'bridge'>): Note => ({
    title: t(NOTE.bridge, { count }),
    line: t(NOTE.bridgeWhy),
  }),
  ground: (t: T): Note => ({ title: t(NOTE.ground), line: t(NOTE.groundWhy) }),
};
