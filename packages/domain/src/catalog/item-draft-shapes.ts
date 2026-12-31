import type { SpecPath } from './spec-shapes';
import type { ComponentKind } from './vocabulary';

/**
 * The add sheet's draft: one own item being typed, before it is
 * sent. A spec value is held by its dotted path (`mppt.maxV`) as `SPEC_FIELDS` names it, `null`
 * while unset; the price is the decimal as typed, `''` unset, so the wire gets what was typed.
 */
export interface ItemDraft {
  readonly kind: ComponentKind;
  readonly brand: string;
  readonly model: string;
  readonly spec: Readonly<Record<string, ItemSpecValue>>;
  readonly schemes: Readonly<Record<string, SchemeDraft>>;
  readonly price: string;
  /** *Add optional values* was pressed: the optional fields show while all are blank. */
  readonly optionalOpen: boolean;
}

export type ItemSpecValue = number | string | null;

export interface SchemeDraft {
  readonly on: boolean;
  readonly reference: string;
}

export type ItemDraftEvent =
  | { readonly type: 'kind'; readonly kind: ComponentKind }
  | { readonly type: 'brand'; readonly value: string }
  | { readonly type: 'model'; readonly value: string }
  | { readonly type: 'spec'; readonly path: string; readonly value: ItemSpecValue }
  | { readonly type: 'scheme'; readonly scheme: string; readonly on: boolean }
  | { readonly type: 'reference'; readonly scheme: string; readonly value: string }
  | { readonly type: 'price'; readonly value: string }
  | { readonly type: 'unfold' };

/**
 * What a field failed on: unset, no value of its kind, out of order with the field it names, or past
 * the ends it names.
 */
export type ItemFieldIssue = 'required' | 'invalid' | 'exceeds' | 'atLeast' | 'range';

export interface ItemFieldFailure {
  /** `brand`, `model`, `spec.<path>` or `certifications.<scheme>` — the body's own field path. */
  readonly path: string;
  readonly issue: ItemFieldIssue;
  /** The spec path it is compared with, on an order gate. */
  readonly than?: SpecPath;
  /** The ends a real panel stays inside, on a `range`. */
  readonly ends?: { readonly min: number; readonly max: number };
}
