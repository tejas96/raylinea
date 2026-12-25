import type { TranslatedText } from '@raylinea/contracts';
import {
  CATALOG_IMPORT_FIELDS,
  type CatalogImportAttentionReason,
  type CatalogImportCells,
  type CatalogImportRowFailure,
  COMPONENT_KINDS,
  type ImportSpecsToFix,
  type SpecPath,
  specFieldNamed,
} from '@raylinea/domain';
import type { Translator } from '../runtime';
import { assembled } from './assembled';
import { specChoiceWord } from './catalog-choice-words';
import { catalogImportWordsBase } from './catalog-import';
import { catalogImportFieldWord } from './catalog-import-fields';
import { catalogKind } from './catalog-settings';
import { dropzoneWords } from './dropzone';
import { numberFieldWords } from './number-field';
import { operationProgressWords } from './operation-progress';
import { SEARCH_FIELD } from './search-field';
import { SELECT } from './select';
import { stepperWords } from './stepper';

type T = Translator['t'];

/** What a row's question or reason names. */
export interface ImportRowWordsFacts {
  readonly product: string;
  readonly named: string | null;
  readonly conflicts: readonly {
    readonly field: string;
    readonly file: string;
    readonly catalog: string;
  }[];
  readonly priceText: string;
  readonly repeat: { readonly row: number; readonly price: string | null } | null;
  readonly unit: string | null;
  readonly specs: ImportSpecsToFix | null;
  readonly cells: CatalogImportCells;
}

const SUB = {
  override: /*i18n*/ { id: 'Row {row} · matched to {product}' },
  own: /*i18n*/ { id: 'Row {row} · matched to your {product}' },
  new: /*i18n*/ { id: 'Row {row} · no match — it becomes your own SKU' },
  notCreated: /*i18n*/ { id: 'Row {row} · no match — not created' },
  matches: /*i18n*/ { id: 'Row {row} · matches {product}' },
  several: /*i18n*/ { id: 'Row {row} · several products match' },
  plain: /*i18n*/ { id: 'Row {row}' },
} as const;

/** Each question a card asks, as the board words it. */
const ASK: Record<CatalogImportAttentionReason, { id: string }> = {
  brand_or_model_missing: /*i18n*/ {
    id: 'This row names no brand or model — fix it in your file, or leave it out.',
  },
  kind_missing: /*i18n*/ { id: 'We cannot tell what kind of item this is — what is it?' },
  price_missing: /*i18n*/ { id: 'The price is empty — what does it cost you?' },
  price_unreadable: /*i18n*/ { id: 'The price reads “{text}” — what does it cost you?' },
  price_below_zero: /*i18n*/ { id: 'The price reads {text} — below zero. What does it cost you?' },
  price_finer_than_minor_unit: /*i18n*/ {
    id: 'The price reads {text} — finer than your currency allows. What does it cost you?',
  },
  spec_missing: /*i18n*/ {
    id: 'Some specs this new product needs are missing — fix them in your file, or leave it out.',
  },
  spec_invalid: /*i18n*/ {
    id: 'Some specs of this new product do not read or cannot be right — fix them in your file, or leave it out.',
  },
  spec_conflict: /*i18n*/ {
    id: '{field}: your file says {file}; the product we carry is {catalog} — which is right?',
  },
  several_matches: /*i18n*/ { id: 'Several products we carry match this row — which one is it?' },
  repeated_in_file: /*i18n*/ {
    id: 'Row {row} has the same item at {price} — which price is right?',
  },
};

/** The price question with the unit the file sells by: *what does one metre cost you?* */
const ASK_PER_UNIT = {
  price_missing: /*i18n*/ { id: 'The price is empty — what does one {unit} cost you?' },
  price_unreadable: /*i18n*/ { id: 'The price reads “{text}” — what does one {unit} cost you?' },
} as const;

const ASK_REPEAT_UNPRICED = /*i18n*/ {
  id: 'Row {row} has the same item — which price is right?',
};

/**
 * The specs a new product waits for, by name. The general sentences of `ASK` and `REASON` stay for a
 * row that names a spec this build does not know: its list is then not the whole of what to fix.
 */
const SPECS = {
  ask: /*i18n*/ {
    id: '{count, plural, one {Fix this spec} other {Fix these specs}} in your file, or leave this row out.',
  },
  reason: /*i18n*/ {
    id: 'This new product needed {count, plural, one {this spec} other {these specs}}. Nothing was created.',
  },
  missing: /*i18n*/ { id: 'Missing: {specs}' },
  unusable: /*i18n*/ { id: 'Cannot be used: {specs}' },
  reads: /*i18n*/ { id: '{spec} “{text}”' },
} as const;

/** A row that disagrees with the product on several specs: one answer settles them all. */
const CONFLICTS = {
  ask: /*i18n*/ { id: 'Your file and the product we carry do not agree — which is right?' },
  reason: /*i18n*/ {
    id: 'Your file and the product we carry did not agree. Nothing was changed for this item.',
  },
  line: /*i18n*/ { id: '{field}: {file} in your file, {catalog} in the catalog' },
} as const;

/** Each reason a left-out row gives in the report. */
const REASON: Record<CatalogImportAttentionReason, { id: string }> = {
  brand_or_model_missing: /*i18n*/ { id: 'The row named no brand or model. Nothing was created.' },
  kind_missing: /*i18n*/ {
    id: 'We could not tell what kind of item this was. Nothing was created.',
  },
  price_missing: /*i18n*/ { id: 'The price cell was empty. Nothing was changed for this item.' },
  price_unreadable: /*i18n*/ {
    id: 'The price read “{text}” — not a number. Nothing was changed for this item.',
  },
  price_below_zero: /*i18n*/ {
    id: 'The price read {text} — below zero. Nothing was changed for this item.',
  },
  price_finer_than_minor_unit: /*i18n*/ {
    id: 'The price read {text} — finer than your currency allows. Nothing was changed for this item.',
  },
  spec_missing: /*i18n*/ {
    id: 'Some specs of this new product were missing. Nothing was created.',
  },
  spec_invalid: /*i18n*/ {
    id: 'Some specs of this new product did not read or cannot be right. Nothing was created.',
  },
  spec_conflict: /*i18n*/ {
    id: '{field}: your file said {file}; the product we carry is {catalog}. Nothing was changed for this item.',
  },
  several_matches: /*i18n*/ {
    id: 'Several products we carry matched this row. Nothing was created.',
  },
  repeated_in_file: /*i18n*/ {
    id: 'Row {row} had the same item at {price}. Nothing was changed for this item.',
  },
};

const FAILURE: Record<CatalogImportRowFailure, { id: string }> = {
  changed_since_preview: /*i18n*/ {
    id: 'This product changed in your catalog after the preview, so the row was not written.',
  },
  not_applied: /*i18n*/ { id: 'Your catalog could not be reached, so the row was not written.' },
};

const LEFT_OUT_BY_YOU = /*i18n*/ {
  id: 'You left this row out. Nothing was changed for this item.',
};

const FIXED = {
  price: /*i18n*/ { id: 'Price set to {value} — ready to import.' },
  answer: /*i18n*/ { id: 'Answered — ready to import.' },
  kind: /*i18n*/ { id: 'Kind set to {value} — ready to import.' },
  pick: /*i18n*/ { id: '{value} chosen — ready to import.' },
  repeat: /*i18n*/ { id: 'This row’s price is used — ready to import.' },
  leftOut: /*i18n*/ { id: 'Left out — nothing changes for this item.' },
} as const;

export type ImportRowSubKind = keyof typeof SUB;

/** The sentence over the lines `specLines` names; `null` where the reason's own sentence stays. */
function overLines(
  t: T,
  tense: 'ask' | 'reason',
  reason: CatalogImportAttentionReason,
  { specs, conflicts }: ImportRowWordsFacts,
): TranslatedText | null {
  // One conflict is asked in one sentence; an old row can hold one with no product to read it from.
  if (reason === 'spec_conflict') return conflicts.length === 1 ? null : t(CONFLICTS[tense]);
  if (reason !== 'spec_missing' && reason !== 'spec_invalid') return null;
  if (specs === null || specs.more) return null;
  return t(SPECS[tense], { count: specs.missing.length + specs.unusable.length });
}

/** A long list breaks after its dot, never inside a name: a name's own spaces do not break. */
const nameOf = (t: T, path: SpecPath): TranslatedText =>
  assembled(catalogImportFieldWord(t, path).replace(/ /g, '\u00A0'));

/**
 * The specs a row is about, by name: a line of the missing, a line of the bad with what the file says
 * of each, or a line for each of several that the file and the product disagree on.
 */
function specLines(
  t: T,
  { specs, cells, conflicts }: ImportRowWordsFacts,
): readonly TranslatedText[] {
  if (conflicts.length > 1) {
    return conflicts.map((conflict) => t(CONFLICTS.line, conflictWords(t, conflict)));
  }
  if (specs === null) return [];
  const listed = (names: readonly TranslatedText[]) => names.join('\u00A0· ');
  const missing = specs.missing.map((path) => nameOf(t, path));
  const unusable = specs.unusable.map((path) =>
    t(SPECS.reads, { spec: nameOf(t, path), text: cells[path] ?? '' }),
  );
  return [
    ...(missing.length > 0 ? [t(SPECS.missing, { specs: listed(missing) })] : []),
    ...(unusable.length > 0 ? [t(SPECS.unusable, { specs: listed(unusable) })] : []),
  ];
}

/** What a spec conflict names: the field, and the catalog's value as a person reads it. */
function conflictWords(
  t: T,
  { field: path, file, catalog }: ImportRowWordsFacts['conflicts'][number],
) {
  const field = CATALOG_IMPORT_FIELDS.find((known) => known === path);
  const kind = path === 'kind' ? COMPONENT_KINDS.find((known) => known === catalog) : undefined;
  const spec = specFieldNamed(path);
  const chosen = spec === null ? null : specChoiceWord(t, spec.path, catalog);
  return {
    field: field === undefined ? path : catalogImportFieldWord(t, field),
    file,
    catalog: kind === undefined ? (chosen ?? catalog) : catalogKind(t, kind),
  };
}

function asked(
  t: T,
  reason: CatalogImportAttentionReason,
  facts: ImportRowWordsFacts,
): TranslatedText {
  const text = facts.priceText;
  if ((reason === 'price_missing' || reason === 'price_unreadable') && facts.unit !== null) {
    return t(ASK_PER_UNIT[reason], { text, unit: facts.unit });
  }
  if (reason === 'repeated_in_file' && facts.repeat?.price === null) {
    return t(ASK_REPEAT_UNPRICED, { row: facts.repeat.row });
  }
  const over = overLines(t, 'ask', reason, facts);
  if (over !== null) return over;
  const [conflict] = facts.conflicts;
  return t(ASK[reason], {
    text,
    ...(conflict === undefined ? {} : conflictWords(t, conflict)),
    row: facts.repeat?.row ?? 0,
    price: facts.repeat?.price ?? '',
  });
}

/** The row words: its sub-line, question, specs by name, report reason and what its fix set. */
export function catalogImportRowWords(t: T) {
  return {
    rowSub: (row: number, product: string | null, kind: ImportRowSubKind) =>
      t(SUB[product === null && (kind === 'matches' || kind === 'override') ? 'plain' : kind], {
        row,
        product: product ?? '',
      }),
    question: (reason: CatalogImportAttentionReason, facts: ImportRowWordsFacts) =>
      asked(t, reason, facts),
    specLines: (facts: ImportRowWordsFacts) => specLines(t, facts),
    reason: (
      facts: ImportRowWordsFacts & {
        readonly attention: CatalogImportAttentionReason | null;
        readonly failure: CatalogImportRowFailure | null;
      },
    ) => {
      if (facts.failure !== null) return t(FAILURE[facts.failure]);
      if (facts.attention === null) return t(LEFT_OUT_BY_YOU);
      const over = overLines(t, 'reason', facts.attention, facts);
      if (over !== null) return over;
      const [conflict] = facts.conflicts;
      return t(REASON[facts.attention], {
        text: facts.priceText,
        ...(conflict === undefined ? {} : conflictWords(t, conflict)),
        row: facts.repeat?.row ?? 0,
        price: facts.repeat?.price ?? '',
      });
    },
    fixedLine: (fix: keyof typeof FIXED, value: string | null) =>
      t(FIXED[fix], { value: value ?? '' }),
  };
}

/** The steps' own words, by a name the wizard's words can carry out of this package. */
export interface ImportStepperWords extends ReturnType<typeof stepperWords> {}

/** Every word of the import wizard, fixed and built from facts. */
export function catalogImportWords(t: T) {
  const stepper: ImportStepperWords = stepperWords(t);
  return {
    ...catalogImportWordsBase(t),
    ...catalogImportRowWords(t),
    selectPlaceholder: t(SELECT.placeholder),
    closeList: t(SELECT.closeList),
    clearSearch: t(SEARCH_FIELD.clear),
    stepper,
    dropzone: dropzoneWords(t),
    numberField: numberFieldWords(t),
    progress: operationProgressWords(t),
  };
}
