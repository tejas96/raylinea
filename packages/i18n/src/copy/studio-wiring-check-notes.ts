import type { TranslatedText } from '@raylinea/contracts';
import type { CablePick, WiringAir, WiringCheck } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { sentencesOf } from './list-of';
import { objectKindName } from './studio-objects';
import { roofNameWord } from './studio-roof-kinds';
import type { WiringFigures } from './studio-wiring-figures';

type T = Translator['t'];

/** *Checks*: what is only guessed, what nobody told, and what a place asks of the people who build it. */
const FROM = {
  station: /*i18n*/ { id: 'Weather station, {km} away' },
  far: /*i18n*/ { id: 'Our guess. The nearest weather station is {km} away' },
  guess: /*i18n*/ { id: 'Our guess. No weather station is near' },
  typed: /*i18n*/ { id: 'You typed it' },
  typedWarm: /*i18n*/ { id: 'You typed it. The weather station says {temperature}' },
  measured: /*i18n*/ { id: 'It measured {temperature}' },
  height: /*i18n*/ { id: 'How high it stands is not known' },
} as const;

/** Where the air is from: with what a lower station measured itself, or that its height is not known. */
export function airFrom(
  t: T,
  { coldC, from, station }: WiringAir,
  /** Our own dawn, where the one typed is much warmer; else `null`. */
  ours: number | null,
  say: WiringFigures,
): TranslatedText {
  if (ours !== null) return t(FROM.typedWarm, { temperature: say.celsius(ours) });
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
  loadWhy: /*i18n*/ { id: 'Look at the power bill, then put it in Site details' },
  meter1: /*i18n*/ { id: 'The meter is 1-phase' },
  meter3: /*i18n*/ { id: 'The meter is 3-phase' },
  told: /*i18n*/ { id: 'As told for this site' },
  noMeter: /*i18n*/ { id: 'No meter: no line comes to the house' },
  noMeterWhy: /*i18n*/ { id: 'Is there a meter? Tell us here' },
  phases: /*i18n*/ { id: '1-phase or 3-phase is not known' },
  phasesWhy: /*i18n*/ { id: 'Look at the meter, then tell us here' },
  noRule: /*i18n*/ { id: 'We know no volt limit for this country' },
  noRuleWhy: /*i18n*/ { id: 'We use what the inverter and the panels take. Ask your engineer' },
  heat: /*i18n*/ { id: 'Panel in the heat: we guess {number} % a degree' },
  volts: /*i18n*/ { id: 'Panel: we guess {volts} V at most' },
  sheet: /*i18n*/ { id: 'Its datasheet does not say it' },
  combiners: /*i18n*/ {
    id: '{count, plural, one {# combiner box} other {# combiner boxes}}, {strings, plural, one {# string} other {# strings}} at most on one',
  },
  combinersWhy: /*i18n*/ { id: 'A fuse for each string, an SPD, a {amps} switch, {size} cable' },
  combinersPast: /*i18n*/ {
    id: 'A fuse for each string, an SPD, {size} cable. No switch is big enough',
  },
  battery: /*i18n*/ { id: 'Battery cable {size}, {percent} lost' },
  batteryFuse: /*i18n*/ { id: 'Fuse {fuse}, for {amps}' },
  batteryFuseIn: /*i18n*/ { id: 'Its fuse is inside the battery. {amps} flow' },
  batteryFuseNone: /*i18n*/ { id: 'No fuse is big enough for {amps}. An engineer splits it' },
  batteryGuess: /*i18n*/ { id: 'We worked the current out from its kW' },
  batteryPort: /*i18n*/ { id: 'Check that the battery port of the inverter takes {size}' },
  batteryPlace: /*i18n*/ { id: 'Where the battery never stands' },
  batteryPlaceWhy: /*i18n*/ {
    id: 'In a bedroom or living room, under the stairs or on the way out',
  },
  batteryAir: /*i18n*/ { id: 'It gives off gas: it needs fresh air' },
  apart: /*i18n*/ {
    id: '{count, plural, other {# batteries, each for its own part of the house}}',
  },
  apartWhy: /*i18n*/ { id: 'In a power cut two inverters never feed one part together' },
  cloudy: /*i18n*/ {
    id: '{hours, plural, one {With no sun the battery runs the house about # hour} other {With no sun the battery runs the house about # hours}}',
  },
  cloudyLoad: /*i18n*/ { id: 'With lights, fans and a fridge (1 kW)' },
  cloudyBare: /*i18n*/ { id: 'On cloudy days the battery can run empty' },
  cloudyWhy: /*i18n*/ { id: 'A generator helps' },
  bridge: /*i18n*/ {
    id: '{count, plural, one {# cable goes over a walkway} other {# cables go over a walkway}}',
  },
  bridgeWhy: /*i18n*/ { id: 'Put a small bridge over it, so nobody trips' },
  overLa: /*i18n*/ { id: 'Higher than the LA: {thing}' },
  overLaWhy: /*i18n*/ { id: '{length} higher. Lightning can hit it first' },
  ground: /*i18n*/ { id: 'On the ground: 50 cm above the highest water' },
  parts: /*i18n*/ { id: '{count, plural, one {# optimiser: {name}} other {# optimisers: {name}}}' },
  partsWhy: /*i18n*/ { id: 'One under each panel in shade' },
  shutParts: /*i18n*/ {
    id: '{count, plural, one {# shut-off part: {name}} other {# shut-off parts: {name}}}',
  },
  shutPartsWhy: /*i18n*/ { id: 'One under each panel' },
  groundWhy: /*i18n*/ {
    id: 'Armoured cable, 60 cm deep, warning tape over it, 30 cm from other cables',
  },
} as const;

const METALS = {
  copper: /*i18n*/ { id: '{size} copper' },
  aluminium: /*i18n*/ { id: '{size} aluminium' },
} as const;

/**
 * "10 mm², 16 mm² copper", or "2 × 300 mm² aluminium" side by side: a size alone may be bought in the wrong
 * metal.
 */
export function sizesSaid(t: T, picks: readonly CablePick[], say: WiringFigures): TranslatedText {
  const sizeOf = ({ mm2, sideBySide }: CablePick) =>
    sideBySide > 1 ? `${say.number(sideBySide)} × ${say.mm2(mm2)}` : say.mm2(mm2);
  const metals = [...new Set(picks.map(({ metal }) => metal))];
  const said = metals.map((metal) => {
    const sizes = picks.filter((pick) => pick.metal === metal);
    return t(METALS[metal], { size: sizes.map(sizeOf).join(', ') });
  });
  return assembled(said.join(', '));
}

/** No datasheet of ours says how thick a cable an inverter's battery port takes. */
export const portAsked = (t: T, pick: CablePick, say: WiringFigures): TranslatedText =>
  t(NOTE.batteryPort, { size: sizesSaid(t, [pick], say) });

type NoteOf<Kind extends WiringCheck['kind']> = WiringCheck & { readonly kind: Kind };
interface Note {
  readonly title: TranslatedText;
  readonly line: TranslatedText;
}

/** The lines of these kinds, each in two: what it is, and what follows from it. */
export const CHECK_NOTES = {
  no_meter: (t: T): Note => ({ title: t(NOTE.noMeter), line: t(NOTE.noMeterWhy) }),
  no_load: (t: T): Note => ({ title: t(NOTE.load), line: t(NOTE.loadWhy) }),
  phases: (t: T, { phases }: NoteOf<'phases'>): Note =>
    phases === null
      ? { title: t(NOTE.phases), line: t(NOTE.phasesWhy) }
      : { title: t(phases === 1 ? NOTE.meter1 : NOTE.meter3), line: t(NOTE.told) },
  no_rule: (t: T): Note => ({ title: t(NOTE.noRule), line: t(NOTE.noRuleWhy) }),
  panel_guess: (t: T, { of, value }: NoteOf<'panel_guess'>, say: WiringFigures): Note => ({
    title:
      of === 'heat'
        ? t(NOTE.heat, { number: say.number(value) })
        : t(NOTE.volts, { volts: say.number(value) }),
    line: t(NOTE.sheet),
  }),
  parts: (t: T, { count, name, shutsOff }: NoteOf<'parts'>): Note => ({
    title: t(shutsOff ? NOTE.shutParts : NOTE.parts, { count, name }),
    line: t(shutsOff ? NOTE.shutPartsWhy : NOTE.partsWhy),
  }),
  combiners: (
    t: T,
    { count, strings, switchA, picks }: NoteOf<'combiners'>,
    say: WiringFigures,
  ): Note => ({
    title: t(NOTE.combiners, { count, strings }),
    line:
      switchA === null
        ? t(NOTE.combinersPast, { size: sizesSaid(t, picks, say) })
        : t(NOTE.combinersWhy, { amps: say.amps(switchA), size: sizesSaid(t, picks, say) }),
  }),
  battery_cable: (t: T, check: NoteOf<'battery_cable'>, say: WiringFigures): Note => {
    const { fuseA, guessed, pick, lossPercent, askPort } = check;
    const amps = say.amps(check.amps);
    const size = sizesSaid(t, [pick], say);
    const fuse =
      fuseA === null
        ? t(NOTE.batteryFuseNone, { amps })
        : fuseA === 'inside'
          ? t(NOTE.batteryFuseIn, { amps })
          : t(NOTE.batteryFuse, { fuse: say.amps(fuseA), amps });
    return {
      title: t(NOTE.battery, { size, percent: say.percent(lossPercent) }),
      line: [
        ...(askPort ? [portAsked(t, pick, say)] : []),
        ...(guessed ? [t(NOTE.batteryGuess)] : []),
      ].reduce((all, next) => sentencesOf(t, all, next), fuse),
    };
  },
  battery_place: (t: T, { air }: NoteOf<'battery_place'>): Note => ({
    title: t(NOTE.batteryPlace),
    line: air
      ? sentencesOf(t, t(NOTE.batteryPlaceWhy), t(NOTE.batteryAir))
      : t(NOTE.batteryPlaceWhy),
  }),
  battery_apart: (t: T, { count }: NoteOf<'battery_apart'>): Note => ({
    title: t(NOTE.apart, { count }),
    line: t(NOTE.apartWhy),
  }),
  cloudy: (t: T, { hours }: NoteOf<'cloudy'>): Note =>
    hours === null
      ? { title: t(NOTE.cloudyBare), line: t(NOTE.cloudyWhy) }
      : {
          title: t(NOTE.cloudy, { hours }),
          line: sentencesOf(t, t(NOTE.cloudyLoad), t(NOTE.cloudyWhy)),
        },
  bridge: (t: T, { count }: NoteOf<'bridge'>): Note => ({
    title: t(NOTE.bridge, { count }),
    line: t(NOTE.bridgeWhy),
  }),
  la_low: (t: T, { is, byM }: NoteOf<'la_low'>, say: WiringFigures): Note => ({
    title: t(NOTE.overLa, {
      thing: 'thing' in is ? objectKindName(t, is.thing) : roofNameWord(t, is.roof),
    }),
    line: t(NOTE.overLaWhy, { length: say.metres(byM) }),
  }),
  ground: (t: T): Note => ({ title: t(NOTE.ground), line: t(NOTE.groundWhy) }),
};
