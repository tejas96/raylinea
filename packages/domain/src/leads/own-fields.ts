/** A question that a company asks of its leads and that we do not know of. */
export const OWN_FIELD_KINDS = ['text', 'number', 'date', 'choice', 'yesNo'] as const;
export type OwnFieldKind = (typeof OWN_FIELD_KINDS)[number];

export interface OwnField {
  readonly id: string;
  readonly kind: OwnFieldKind;
  /** For a choice: what one can choose, in its order. */
  readonly options: readonly string[];
}

/** As it is stored: a day as `YYYY-MM-DD`, a choice as the chosen text. */
export type OwnValue = string | number | boolean;

export const OWN_FIELDS_MAX = 50;
export const OWN_FIELD_NAME_MAX = 60;
export const OWN_OPTIONS_MAX = 50;
export const OWN_TEXT_MAX = 500;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

/** Whether a value can stand in a field. A choice that the company took off its list later stays readable. */
export function isOwnValue(field: OwnField, value: OwnValue): boolean {
  switch (field.kind) {
    case 'text':
      return typeof value === 'string' && value.length <= OWN_TEXT_MAX;
    case 'number':
      return typeof value === 'number' && Number.isFinite(value);
    case 'date':
      return typeof value === 'string' && DAY.test(value) && !Number.isNaN(Date.parse(value));
    case 'choice':
      return typeof value === 'string' && field.options.includes(value);
    case 'yesNo':
      return typeof value === 'boolean';
  }
}
