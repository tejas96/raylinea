/** `TimeField`'s own words (`packages/ui`'s `TimeFieldWords`). */
import type { Translator } from '../runtime';

const TIME_FIELD = {
  selectTime: /*i18n*/ { id: 'Select a time' },
  open: /*i18n*/ { id: 'Show the times' },
  none: /*i18n*/ { id: 'Type a time from {from} to {to}' },
} as const;

export function timeFieldWords(t: Translator['t']) {
  return {
    selectTime: t(TIME_FIELD.selectTime),
    open: t(TIME_FIELD.open),
    none: (from: string, to: string) => t(TIME_FIELD.none, { from, to }),
  };
}
