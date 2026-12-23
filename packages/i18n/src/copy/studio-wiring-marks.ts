import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { assembled } from './assembled';

type T = Translator['t'];

/** The marks over the house in the Wiring step (`T-M05-006`, `A2`): a word or a figure each. */
const MARK = {
  panels: /*i18n*/ { id: '{count, plural, one {# panel} other {# panels}}' },
  string: /*i18n*/ {
    id: '{count, plural, one {Open string {nth}, # panel} other {Open string {nth}, # panels}}',
  },
  free: /*i18n*/ {
    id: '{count, plural, one {# panel is on no string. Open it} other {# panels are on no string. Open them}}',
  },
  meter: /*i18n*/ { id: 'Meter' },
  guess: /*i18n*/ { id: 'Meter? Tap to move' },
  board: /*i18n*/ { id: 'Breaker box' },
  main: /*i18n*/ { id: 'Main breaker box' },
  joins: /*i18n*/ { id: 'Main electrical panel' },
  solarMeter: /*i18n*/ { id: 'Solar meter' },
  lock: /*i18n*/ { id: 'Lock switch' },
  controller: /*i18n*/ { id: 'Controller' },
  battery: /*i18n*/ { id: 'Battery' },
  backup: /*i18n*/ { id: 'Backup switch' },
  combiner: /*i18n*/ { id: 'Combiner box' },
  looks: /*i18n*/ { id: '{string}. It needs a look' },
  inside: /*i18n*/ { id: '{inverter} goes inside' },
  inverters: /*i18n*/ { id: '{count, plural, one {# inverter} other {# inverters}}' },
  sun: /*i18n*/ { id: '{count, number} h' },
  open: /*i18n*/ { id: 'Open {inverter}' },
  move: /*i18n*/ { id: 'Move {what}' },
} as const;

const THING = {
  ...{ meter: MARK.meter, ac: MARK.board, main: MARK.main, joins: MARK.joins },
  ...{ solar_meter: MARK.solarMeter, lock_switch: MARK.lock, controller: MARK.controller },
  ...{ battery: MARK.battery, backup: MARK.backup, dc: MARK.combiner },
} as const;

export function studioWiringMarksWords(t: T) {
  return {
    panels: (count: number) => t(MARK.panels, { count }),
    /** `looks`: something is wrong with it, which its red or amber tag says to the eye. */
    openString: (nth: number, count: number, looks: boolean): TranslatedText => {
      const string = t(MARK.string, { nth, count });
      return looks ? t(MARK.looks, { string }) : string;
    },
    openFree: (count: number) => t(MARK.free, { count }),
    thing: (what: keyof typeof THING, guess: boolean) => t(guess ? MARK.guess : THING[what]),
    inside: (inverter: string) => t(MARK.inside, { inverter }),
    inverters: (count: number) => t(MARK.inverters, { count }),
    /** "2 × 10 kW": inverters of one size whose tags would touch. */
    many: (count: number, kw: string): TranslatedText => assembled(`${count} × ${kw}`),
    /** "1 · 10 kW": one of two or three; from four on its number alone. */
    one: (nth: number, kw: string | null): TranslatedText =>
      assembled(kw === null ? `${nth}` : `${nth} · ${kw}`),
    /** Hours of sun a day on a wall. */
    sun: (count: number) => t(MARK.sun, { count }),
    open: (inverter: string) => t(MARK.open, { inverter }),
    move: (what: string) => t(MARK.move, { what }),
  };
}
