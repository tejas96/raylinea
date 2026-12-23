import type { TranslatedText } from '@raylinea/contracts';
import type { CatalogSpec, ComponentKind, SpecPath } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { specChoiceWord } from './catalog-choice-words';
import { addItemFieldWords } from './catalog-spec-words';

type T = Translator['t'];

/** One spec as an item's detail shows it in its grid: the field's name over its value. */
export interface CatalogSpecCell {
  readonly label: TranslatedText;
  readonly value: string;
}

/**
 * The facts an installer sizes and quotes with, per kind, in the grid's order: the headline rating
 * first, then what string sizing and the customer's questions need. An optional fact the item does
 * not carry draws no cell.
 */
const CELLS: { readonly [Kind in ComponentKind]: readonly SpecPath<Kind>[] } = {
  panel: ['watt', 'technology', 'vocV', 'iscA', 'warrantyYears', 'weightKg'],
  inverter: ['acKw', 'phases', 'mppt.count', 'maxDcV', 'efficiencyPct', 'warrantyYears'],
  battery: ['usableKwh', 'chemistry', 'powerKw', 'cycleLife', 'warrantyYears', 'weightKg'],
  micro_inverter: ['ratedAcW', 'warrantyYears'],
  optimiser: ['ratedInputW', 'warrantyYears'],
};

const WARRANTY = /*i18n*/ { id: '{count, plural, one {# year} other {# years}}' };

/** The raw value at a spec's dotted path, or `undefined` where the item does not carry it. */
function valueAt(spec: CatalogSpec, path: string): unknown {
  if (path === 'mppt.count') return spec.kind === 'inverter' ? spec.mppt.count : undefined;
  return (spec as unknown as Readonly<Record<string, unknown>>)[path];
}

function wordOf(t: T, path: SpecPath, value: number, number: (n: number) => string) {
  if (path === 'warrantyYears') return t(WARRANTY, { count: value });
  const { unit } = addItemFieldWords(t, path);
  if (unit === null) return number(value);
  /* A percentage sits against its figure; every other symbol stands a space apart. */
  return unit === '%' ? `${number(value)}%` : `${number(value)} ${unit}`;
}

/**
 * An item's spec as its detail's grid: each cell its field's own name (the add sheet's) over the
 * value in the market's numerals, a symbol unit as written (`CLAUDE.md` §9) and a word in the
 * reader's language.
 */
export function catalogSpecCells(
  t: T,
  spec: CatalogSpec,
  number: (value: number) => string,
): readonly CatalogSpecCell[] {
  return CELLS[spec.kind].flatMap((path) => {
    const value = valueAt(spec, path);
    if (typeof value !== 'number' && typeof value !== 'string') return [];
    const { label } = addItemFieldWords(t, path);
    const chosen = specChoiceWord(t, path, value);
    if (chosen !== null) return [{ label, value: chosen }];
    return [{ label, value: typeof value === 'string' ? value : wordOf(t, path, value, number) }];
  });
}
