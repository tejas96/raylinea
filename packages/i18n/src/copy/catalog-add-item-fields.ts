import type { TranslatedText } from '@raylinea/contracts';
import { type ItemFieldFailure, PANEL_FALL_MAX_PCT, specFieldNamed } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { addItemFieldWords } from './catalog-spec-words';

type T = Translator['t'];

const FAILED = {
  needed: /*i18n*/ { id: 'Needed.' },
  tooLong: /*i18n*/ { id: 'Up to 120 characters.' },
  positive: /*i18n*/ { id: 'Must be more than 0.' },
  belowZero: /*i18n*/ { id: 'Must be below 0.' },
  belowHundred: /*i18n*/ { id: 'Must be more than 0 and below 100.' },
  upToHundred: /*i18n*/ { id: 'Must be more than 0 and at most 100.' },
  upTo: /*i18n*/ { id: 'Must be more than 0 and at most {max, number}.' },
  whole: /*i18n*/ { id: 'Must be a whole number above 0.' },
  exceeds: /*i18n*/ { id: '{field} must be more than {other}.' },
  atLeast: /*i18n*/ { id: '{field} must be at least {other}.' },
  range: /*i18n*/ { id: '{field} must be from {min, number} to {max, number} {unit}.' },
  reference: /*i18n*/ { id: 'Enter the {scheme} list reference, or switch it off.' },
} as const;

const POSITIVE_ONE_HUNDRED = new Set(['bifacialityPct']);
const BELOW_ONE_HUNDRED = new Set(['efficiencyPct']);

const UP_TO: ReadonlyMap<string, number> = new Map(Object.entries(PANEL_FALL_MAX_PCT));

function invalidWords(t: T, field: string): TranslatedText {
  const spec = specFieldNamed(field);
  if (field === 'brand' || field === 'model' || spec?.text) return t(FAILED.tooLong);
  if (spec?.belowZero) return t(FAILED.belowZero);
  if (BELOW_ONE_HUNDRED.has(field)) return t(FAILED.belowHundred);
  if (POSITIVE_ONE_HUNDRED.has(field)) return t(FAILED.upToHundred);
  if (spec?.whole) return t(FAILED.whole);
  const max = UP_TO.get(field);
  if (max !== undefined) return t(FAILED.upTo, { max });
  return t(FAILED.positive);
}

/** A failed field's words, under the field; `spec.` and `certifications.` are dropped to name it. */
export function catalogItemFailureWords(t: T, failure: ItemFieldFailure): TranslatedText {
  const field = failure.path.replace(/^spec\./, '');
  if (failure.path.startsWith('certifications.')) {
    return t(FAILED.reference, { scheme: failure.path.slice('certifications.'.length) });
  }
  switch (failure.issue) {
    case 'required':
      return t(FAILED.needed);
    case 'invalid':
      return invalidWords(t, field);
    case 'range': {
      const named = specFieldNamed(field);
      if (named === null || failure.ends === undefined) return invalidWords(t, field);
      const { label, unit } = addItemFieldWords(t, named.path);
      return t(FAILED.range, { field: label, ...failure.ends, unit: unit ?? '' });
    }
    case 'exceeds':
    case 'atLeast': {
      const larger = specFieldNamed(field);
      if (larger === null || failure.than === undefined) return invalidWords(t, field);
      return t(FAILED[failure.issue], {
        field: addItemFieldWords(t, larger.path).label,
        other: addItemFieldWords(t, failure.than).label,
      });
    }
  }
}

/** Every failed field's words, by its body path — what the sheet shows under each field. */
export function catalogItemFailuresOf(
  t: T,
  failures: readonly ItemFieldFailure[],
): Readonly<Record<string, TranslatedText>> {
  return Object.fromEntries(
    failures.map((failure) => [failure.path, catalogItemFailureWords(t, failure)]),
  );
}
