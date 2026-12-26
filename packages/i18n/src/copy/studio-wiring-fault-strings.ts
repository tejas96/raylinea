import type { StringFault } from '@raylinea/domain';

/** What is wrong with a string, in two lines: what it is, and what it does. */
export const STRING: Readonly<Record<StringFault, readonly [{ id: string }, { id: string }]>> = {
  breaks: [
    /*i18n*/ { id: 'String {string} is too long for this cold place' },
    /*i18n*/ { id: 'It can break the inverter' },
  ],
  over_limit: [
    /*i18n*/ { id: 'String {string} is too long for this cold place' },
    /*i18n*/ { id: 'It has more volts than the rule allows' },
  ],
  short_over: [
    /*i18n*/ { id: 'String {string} is too strong for its input in a short circuit' },
    /*i18n*/ { id: 'It gives {gives}. This inverter takes {takes}' },
  ],
  stops: [
    /*i18n*/ { id: 'String {string} is too short' },
    /*i18n*/ { id: 'The inverter stops on a hot day' },
  ],
  two_models: [
    /*i18n*/ { id: 'String {string} has two kinds of panel' },
    /*i18n*/ { id: 'Put one kind on each string' },
  ],
  unequal: [
    /*i18n*/ { id: 'String {string} is not equal to the one beside it' },
    /*i18n*/ { id: 'Strings on one input need as many panels, of the same kind' },
  ],
  other_way: [
    /*i18n*/ { id: 'String {string} and the one beside it face two ways' },
    /*i18n*/ { id: 'A little power is lost' },
  ],
  input_full: [
    /*i18n*/ { id: 'Too many strings on the input of string {string}' },
    /*i18n*/ { id: 'Move one to another input' },
  ],
  two_ways: [
    /*i18n*/ { id: 'Panels of string {string} face two ways' },
    /*i18n*/ { id: 'The weaker side sets its power' },
  ],
  waits: [
    /*i18n*/ { id: 'String {string} is a bit long' },
    /*i18n*/ { id: 'The inverter waits on a cold dawn' },
  ],
  clips: [
    /*i18n*/ { id: 'String {string} gives more than its input takes' },
    /*i18n*/ { id: 'A little power is lost at noon' },
  ],
  line_full: [
    /*i18n*/ { id: 'Line {string} has too many panels' },
    /*i18n*/ { id: 'Its cable cannot carry them. Move some to another line' },
  ],
  small_no_fit: [
    /*i18n*/ { id: 'The panels of line {string} do not fit its small inverters' },
    /*i18n*/ { id: 'Pick another small inverter' },
  ],
};

/** The second line of `short_over` where the inverter's datasheet does not say what it takes. */
export const SHORT_GUESSED = /*i18n*/ {
  id: 'It gives {gives}. We guess that this inverter takes {takes}',
};

/** The same of several strings at once. */
export const SHORT_GUESSED_MANY = {
  title: /*i18n*/ {
    id: '{count, number} strings may be too strong for their inputs in a short circuit',
  },
  line: /*i18n*/ { id: 'We guess what their inverter takes. Type the real number' },
} as const;

/** Some panels of a string stand in shade for much of the day (`E04`). */
export const SHADE = {
  title: /*i18n*/ {
    id: '{count, plural, one {# panel pulls string {string} down} other {# panels pull string {string} down}}',
  },
  less: /*i18n*/ { id: 'Shade: this string makes about {percent} less' },
} as const;

/** The same of several strings at once. */
export const STRINGS: Readonly<Record<StringFault | 'loses' | 'shaded', { id: string }>> = {
  shaded: /*i18n*/ { id: 'Shade pulls {count, number} strings down' },
  breaks: /*i18n*/ { id: '{count, number} strings are too long for this cold place' },
  over_limit: /*i18n*/ { id: '{count, number} strings are too long for this cold place' },
  short_over: /*i18n*/ {
    id: '{count, number} strings are too strong for their inputs in a short circuit',
  },
  stops: /*i18n*/ { id: '{count, number} strings are too short' },
  two_models: /*i18n*/ { id: '{count, number} strings have two kinds of panel' },
  unequal: /*i18n*/ {
    id: '{count, number} strings are not equal to the ones beside them',
  },
  other_way: /*i18n*/ {
    id: '{count, number} strings face another way than the ones beside them',
  },
  input_full: /*i18n*/ { id: '{count, number} strings are too many for their inputs' },
  two_ways: /*i18n*/ { id: '{count, number} strings have panels that face two ways' },
  waits: /*i18n*/ { id: '{count, number} strings are a bit long' },
  clips: /*i18n*/ { id: '{count, number} strings give more than their input takes' },
  line_full: /*i18n*/ { id: '{count, number} lines have too many panels' },
  small_no_fit: /*i18n*/ {
    id: 'The panels of {count, number} lines do not fit their small inverters',
  },
  loses: /*i18n*/ { id: '{count, number} strings lose too much in the cable' },
};

/** What follows for several of them, where one of them says a number of its own. */
export const STRINGS_WHY: Partial<Record<keyof typeof STRINGS, { id: string }>> = {
  shaded: /*i18n*/ { id: 'Each of them makes less power' },
  short_over: /*i18n*/ { id: 'Pick an inverter that takes more current' },
  loses: /*i18n*/ { id: 'A thicker cable loses less, and so does a nearer inverter' },
};
