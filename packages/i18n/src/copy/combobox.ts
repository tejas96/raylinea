/** `Combobox`'s and `MultiCombobox`'s own words (`packages/ui`'s `ComboboxWords`). */
import type { Translator } from '../runtime';

const COMBOBOX = {
  open: /*i18n*/ { id: 'Show the list' },
  clear: /*i18n*/ { id: 'Clear the choice' },
  empty: /*i18n*/ { id: 'Nothing here yet' },
  none: /*i18n*/ { id: 'Nothing found for “{query}”' },
  waiting: /*i18n*/ { id: 'Searching' },
  failed: /*i18n*/ { id: 'The list did not load' },
  retry: /*i18n*/ { id: 'Try again' },
  remove: /*i18n*/ { id: 'Remove {name}' },
} as const;

export function comboboxWords(t: Translator['t']) {
  return {
    open: t(COMBOBOX.open),
    clear: t(COMBOBOX.clear),
    none: (query: string) => (query === '' ? t(COMBOBOX.empty) : t(COMBOBOX.none, { query })),
    waiting: t(COMBOBOX.waiting),
    failed: t(COMBOBOX.failed),
    retry: t(COMBOBOX.retry),
    remove: (name: string) => t(COMBOBOX.remove, { name }),
  };
}
