import type { Translator } from '../runtime';

type T = Translator['t'];

/** A number on its slider, and what it does (`E63`, `E16`). */
const NUMBER = {
  cold: /*i18n*/ { id: 'Coldest dawn' },
  export: /*i18n*/ { id: 'Most that goes to the grid' },
  inside: /*i18n*/ { id: 'Cable inside the room' },
  short: /*i18n*/ { id: 'Most current for a short circuit' },
  fit: /*i18n*/ { id: '{from, number} to {to, number} panels fit in a string' },
  station: /*i18n*/ { id: 'The nearest weather station is {km} away' },
  dawnWarm: /*i18n*/ { id: 'The weather station says {temperature}' },
  dawnWarmWhy: /*i18n*/ { id: 'A warmer dawn lets strings get too long.' },
  dawnUnder: /*i18n*/ { id: 'A cold dawn is below the hottest day here, {temperature}.' },
  farGuess: /*i18n*/ { id: 'Far from our guess, {figure}' },
  farGuessWhy: /*i18n*/ { id: 'Look at the datasheet again.' },
  exportAll: /*i18n*/ { id: 'All of it goes out' },
  exportSome: /*i18n*/ { id: 'The inverter holds the rest back' },
  insideWhy: /*i18n*/ { id: 'It is not drawn. It counts in the cable to buy.' },
  sheet: /*i18n*/ { id: 'The datasheet names it “max. short-circuit current”.' },
  guess: /*i18n*/ { id: 'We guess {figure}' },
  useGuess: /*i18n*/ { id: 'Use the guess' },
  engineer: /*i18n*/ { id: 'A guess lets you go on. The engineer sees it.' },
} as const;

export function numberWords(t: T) {
  return {
    cold: t(NUMBER.cold),
    export: t(NUMBER.export),
    inside: t(NUMBER.inside),
    fact: t(NUMBER.short),
    fit: ([from, to]: readonly [number, number]) => t(NUMBER.fit, { from, to }),
    station: (km: string) => t(NUMBER.station, { km }),
    dawnWarm: (temperature: string) => t(NUMBER.dawnWarm, { temperature }),
    dawnWarmWhy: t(NUMBER.dawnWarmWhy),
    dawnUnder: (temperature: string) => t(NUMBER.dawnUnder, { temperature }),
    farGuess: (figure: string) => t(NUMBER.farGuess, { figure }),
    farGuessWhy: t(NUMBER.farGuessWhy),
    goesOut: (all: boolean) => t(all ? NUMBER.exportAll : NUMBER.exportSome),
    insideWhy: t(NUMBER.insideWhy),
    sheet: t(NUMBER.sheet),
    guess: (figure: string) => t(NUMBER.guess, { figure }),
    useGuess: t(NUMBER.useGuess),
    engineer: t(NUMBER.engineer),
  };
}
