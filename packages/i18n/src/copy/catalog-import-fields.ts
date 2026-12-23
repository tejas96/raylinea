import type { TranslatedText } from '@raylinea/contracts';
import { CATALOG_IMPORT_FIELDS, type CatalogImportField } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { addItemFieldWords } from './catalog-spec-words';

/**
 * The fields a price list's column can fill (`SCR-M01-17` step 2): the product's vocabulary, which
 * translates, beside the file's own headers, which never do (brief decision 4). A spec is named by the
 * add sheet's own word, its unit behind it, so a person finds it by one name on the form, on a column
 * and on a row that lacks it.
 */
const OWN = {
  kind: /*i18n*/ { id: 'Kind' },
  brand: /*i18n*/ { id: 'Brand' },
  model: /*i18n*/ { id: 'Model / SKU' },
  rate: /*i18n*/ { id: 'Price per unit' },
} as const;

const hasOwn = (field: CatalogImportField): field is keyof typeof OWN => field in OWN;

export function catalogImportFieldWord(
  t: Translator['t'],
  field: CatalogImportField,
): TranslatedText {
  if (hasOwn(field)) return t(OWN[field]);
  const { label, unit } = addItemFieldWords(t, field);
  return unit === null ? label : assembled(`${label} (${unit})`);
}

export function catalogImportFields(
  t: Translator['t'],
): Record<CatalogImportField, TranslatedText> {
  return Object.fromEntries(
    CATALOG_IMPORT_FIELDS.map((field) => [field, catalogImportFieldWord(t, field)]),
  ) as Record<CatalogImportField, TranslatedText>;
}
