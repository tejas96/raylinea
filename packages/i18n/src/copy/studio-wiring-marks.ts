import type { TranslatedText } from '@raylinea/contracts';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { boxNamed, type WiringFigures } from './studio-wiring-figures';

type T = Translator['t'];

/** The marks over the house in the Wiring step: a word or a figure each. */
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
  board: /*i18n*/ { id: '{box}' },
  main: /*i18n*/ { id: 'Main {box}' },
  joins: /*i18n*/ { id: 'Main electrical panel' },
  solarMeter: /*i18n*/ { id: 'Generation meter' },
  lock: /*i18n*/ { id: 'AC isolator (lockable)' },
  controller: /*i18n*/ { id: 'Zero-export device' },
  battery: /*i18n*/ { id: 'Battery' },
  backup: /*i18n*/ { id: 'Changeover switch' },
  combiner: /*i18n*/ { id: 'Combiner box (SCB)' },
  looks: /*i18n*/ { id: '{string}. It needs a look' },
  inside: /*i18n*/ {
    id: '{count, plural, one {{inverter} goes inside} other {{inverter} go inside}}',
  },
  insideSome: /*i18n*/ {
    id: '{count, plural, one {{inverter}, # goes inside} other {{inverter}, # go inside}}',
  },
  inverters: /*i18n*/ { id: '{count, plural, one {# inverter} other {# inverters}}' },
  sun: /*i18n*/ { id: '{count, number} h' },
  open: /*i18n*/ { id: 'Open {inverter}' },
  move: /*i18n*/ { id: 'Move {what}' },
} as const;

const THING = {
  ...{ meter: MARK.meter, ac: MARK.board, main: MARK.main, joins: MARK.joins },
  ...{ solar_meter: MARK.solarMeter, lock_switch: MARK.lock, controller: MARK.controller },
  ...{ battery: MARK.battery, backup: MARK.backup, dc: MARK.combiner },
  dcdb: MARK.board,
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
    thing: (what: keyof typeof THING, guess: boolean, say: WiringFigures) =>
      t(guess ? MARK.guess : THING[what], {
        box: boxNamed(what, say),
      }),
    /** "DCDB 2": the one before inverter 2. */
    nth: (thing: string, nth: number): TranslatedText => assembled(`${thing} ${nth}`),
    /** `count` of them go inside; `all`: how many the tag stands for. */
    inside: (inverter: string, all: number, count: number) =>
      t(count < all ? MARK.insideSome : MARK.inside, { inverter, count }),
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
