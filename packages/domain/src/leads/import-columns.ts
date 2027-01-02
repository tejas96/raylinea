import type { AddressPack } from '../address/pack';
import type { ConnectionFact, EnergyPack } from '../energy/pack';
import type { OwnField, OwnFieldKind } from './own-fields';

/** What a column of a sheet holds, and so how its cells are read. */
export type ImportCellKind = 'text' | 'phone' | 'email' | 'number' | 'money' | 'date' | 'list';
export const IMPORT_GROUPS = ['contact', 'address', 'lead', 'energy', 'own'] as const;
export type ImportGroup = (typeof IMPORT_GROUPS)[number];

export interface ImportColumn {
  /** `name`, `address.city`, `own.<id>`. */
  readonly key: string;
  readonly group: ImportGroup;
  readonly kind: ImportCellKind;
}

const CONTACT = [
  ['name', 'text'],
  ['phone', 'phone'],
  ['phone2', 'phone'],
  ['email', 'email'],
  ['type', 'list'],
  ['language', 'list'],
] as const;
const LEAD = [
  ['stage', 'list'],
  ['source', 'list'],
  ['owner', 'list'],
  ['partner', 'list'],
  ['arrivedOn', 'date'],
  ['followUpOn', 'date'],
  ['closedOn', 'date'],
  ['value', 'money'],
  ['sizeKwp', 'number'],
  ['lostReason', 'list'],
  ['pays', 'list'],
  ['lender', 'text'],
  ['roofType', 'list'],
  ['notes', 'text'],
] as const;
const CONNECTION: Readonly<Record<ConnectionFact, ImportCellKind>> = {
  gridCompany: 'text',
  accountNumber: 'text',
  meterNumber: 'text',
  tariff: 'text',
  phases: 'number',
  load: 'number',
};
const USE = [
  ['monthlyUse', 'number'],
  ['yearlyUse', 'number'],
  ['bill', 'money'],
] as const;

const OWN_KINDS: Readonly<Record<OwnFieldKind, ImportCellKind>> = {
  text: 'text',
  number: 'number',
  date: 'date',
  choice: 'list',
  yesNo: 'list',
};

/** Every column that an import of this market and this company can take, in the order of the template. */
export function importColumnsOf(
  { address, energy }: { readonly address: AddressPack; readonly energy: EnergyPack },
  ownFields: readonly OwnField[],
): readonly ImportColumn[] {
  const rows = (group: ImportGroup, list: readonly (readonly [string, ImportCellKind])[]) =>
    list.map(([key, kind]) => ({ key, group, kind }));
  return [
    ...rows('contact', CONTACT),
    ...rows(
      'address',
      address.parts.filter(({ isAsked }) => isAsked).map(({ name }) => [`address.${name}`, 'text']),
    ),
    ...rows('lead', LEAD),
    ...rows(
      'energy',
      energy.asks.map((fact) => [fact, CONNECTION[fact]]),
    ),
    ...rows('energy', USE),
    ...rows(
      'own',
      ownFields.map(({ id, kind }) => [`own.${id}`, OWN_KINDS[kind]]),
    ),
  ];
}

/** Where a column of the sheet goes: to a field, as a line into the notes, or nowhere. */
export type ColumnTarget = string;
export const TO_NOTES = 'toNotes';
export const TO_NOWHERE = 'nowhere';

const NO_SIGN = /[^\p{L}\p{N}]+/gu;
/** A heading without its marks: "Mobile No.*" is "mobile no". */
export const plainName = (text: string): string =>
  text.normalize('NFKC').toLocaleLowerCase('en').replaceAll(NO_SIGN, ' ').trim();

const LEAST = 4;
/** "Phone (office)" is a phone, and "Colour of the roof" is no kind of roof: a name leads, or is most of it. */
const isMostOf = (words: string, name: string) =>
  name.length >= LEAST &&
  ` ${words} `.includes(` ${name} `) &&
  (words.startsWith(name) || name.length * 2 >= words.length);

/** How many rows may stand above the headings: a title, a date, an empty line. */
const ROWS_ABOVE_MAX = 10;
const SURE_OF_HEADINGS = 2;

/** Where the headings stand: the row near the top with the most names that we know, else the first one. */
export function headingRowOf(
  rows: readonly (readonly string[])[],
  known: ReadonlyMap<string, string>,
): number {
  const knownIn = (row: readonly string[]) =>
    new Set(row.flatMap((cell) => known.get(plainName(cell)) ?? [])).size;
  const counts = rows.slice(0, ROWS_ABOVE_MAX).map(knownIn);
  const most = Math.max(0, ...counts);
  return most < SURE_OF_HEADINGS ? 0 : counts.indexOf(most);
}

/**
 * The field that each heading means, each field once. `known` holds every name that people write for a
 * field, in all our languages, already plain. What nobody knows goes into the notes, so nothing is lost.
 */
export function guessColumns(
  headings: readonly string[],
  known: ReadonlyMap<string, string>,
): readonly ColumnTarget[] {
  const taken = new Set<string>();
  const exact = headings.map((heading) => known.get(plainName(heading)));
  for (const key of exact) if (key !== undefined) taken.add(key);
  const seen = new Set<string>();
  return headings.map((heading, at) => {
    const sure = exact[at];
    if (sure !== undefined && !seen.has(sure)) {
      seen.add(sure);
      return sure;
    }
    const words = plainName(heading);
    if (words === '') return TO_NOWHERE;
    const near = [...known].find(([name, key]) => !taken.has(key) && isMostOf(words, name));
    if (near === undefined) return TO_NOTES;
    taken.add(near[1]);
    return near[1];
  });
}

/** What a word of the sheet means, among the names of a list; `null` when none fits. */
export const guessName = (value: string, known: ReadonlyMap<string, string>): string | null =>
  known.get(plainName(value)) ?? null;
