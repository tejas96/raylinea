import type { Read } from '@raylinea/domain';
import { useState } from 'react';
import { useLastReady } from '../../primitives/use-last-ready';
import { useComboboxFilter } from '../../shadcn/combobox';
import type { ComboboxAdd, ComboboxOption, ComboboxSearch } from './Combobox.types';

/** The `value` of the row that adds what was typed. No record's own id holds a space. */
const ADD = 'add what was typed';
const NONE: readonly ComboboxOption[] = [];

export const isAdd = (option: ComboboxOption) => option.value === ADD;
export const isSame = (one: ComboboxOption, other: ComboboxOption) => one.value === other.value;
export const nameOf = (option: ComboboxOption) => option.label;

const isSearch = (options: readonly ComboboxOption[] | ComboboxSearch): options is ComboboxSearch =>
  'onQuery' in options;

/** What changed the words in the field. Only the person's own typing is a search. */
type Because = { readonly reason: 'input-change' | (string & {}) };

type Contains = (words: string, query: string) => boolean;

/** A phone number is typed with its spaces or with none. */
const isNumber = (query: string) => /^[\d\s+().-]{3,}$/.test(query);
const figuresOf = (words: string) => words.replace(/\D/g, '');

/** How well an option fits: a word of its name starts so, its name holds it, or what is said about it. */
function fitOf({ label, about = '' }: ComboboxOption, query: string, contains: Contains) {
  if (contains(` ${label}`, ` ${query}`)) return 0;
  if (contains(label, query)) return 1;
  if (contains(about, query)) return 2;
  return isNumber(query) && figuresOf(about).includes(figuresOf(query)) ? 2 : null;
}

/** What fits, the best first; alike ones keep the order they came in. */
function bestFirst(options: readonly ComboboxOption[], query: string, contains: Contains) {
  return options
    .flatMap((option) => {
      const fit = fitOf(option, query, contains);
      return fit === null ? [] : [{ option, fit }];
    })
    .sort((one, other) => one.fit - other.fit)
    .map(({ option }) => option);
}

/**
 * The typed words and the rows that fit them. The name of the one chosen stands in the field too, and
 * is no search: the whole list is there again when the field opens.
 */
export function useOptions(
  options: readonly ComboboxOption[] | ComboboxSearch,
  add: ComboboxAdd | undefined,
) {
  const [typed, setTyped] = useState('');
  const { contains } = useComboboxFilter({ sensitivity: 'base' });
  const query = typed.trim();
  const search = isSearch(options) ? options : undefined;
  const found: Read<readonly ComboboxOption[]> = isSearch(options)
    ? options.found
    : { kind: 'ready', value: options };
  const all = useLastReady(found) ?? NONE;
  const rows = query === '' || search !== undefined ? all : bestFirst(all, query, contains);
  const known = all.some(({ label }) => label.toLowerCase() === query.toLowerCase());
  const answered = found.kind === 'ready' || found.kind === 'empty';
  const adds = add !== undefined && query !== '' && !known && answered;
  return {
    query,
    found,
    none: search?.none,
    rows: adds ? [...rows, { value: ADD, label: query }] : rows,
    onInputValueChange: (next: string, { reason }: Because) => {
      const now = reason === 'input-change' ? next : '';
      if (now === typed) return;
      setTyped(now);
      search?.onQuery(now.trim());
    },
  };
}
