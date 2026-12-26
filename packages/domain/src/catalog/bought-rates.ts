import type { BomGroupName } from '../studio/bom';
import type { BomOwn } from '../studio/hand-bom';
import type { PurchaseKind } from '../tax/pack';

/**
 * What a rate of the BOM is for, and which rate counts. A rate is never in the design document, which every
 * reader of a design may open: it lives with the company, or beside one design, behind the right to money. The
 * studio counts and names no price, so what its lines cost stands here, beside the prices.
 */

/** The thing as it is bought: two lines that a supplier sells at one price are one thing. */
export type BoughtThing =
  /** A kilo of steel, whatever the section: the price book's own rate. */
  | { readonly of: 'steel' }
  /** An item of the catalog: its own price there. */
  | { readonly of: 'item'; readonly item: string }
  /** All else, by every fact that gives it another price, and by the roll or the box it is ordered in. */
  | { readonly of: 'part'; readonly key: string };

/** The longest key of a thing: a line's own key, with the pack it is ordered in. */
export const BOUGHT_KEY_MAX = 600;
export const SUPPLIER_NAME_MAX = 120;
/** The most lines priced at once: more than any BOM has. */
export const BOM_COST_LINES_MAX = 2000;

/** A thing as one text: what a row names it by, and a map finds it by. */
export function boughtKeyOf(thing: BoughtThing): string {
  if (thing.of === 'steel') return 'steel';
  return thing.of === 'item' ? `item:${thing.item}` : `part:${thing.key}`;
}

/** A typed word, where small and capital letters and a space too many make no other word. */
export const plainWord = (word: string): string => word.trim().replace(/\s+/g, ' ').toLowerCase();

type OwnNamed = Pick<BomOwn, 'name' | 'named' | 'option' | 'unit'>;

function ownCalled({ name, named, option }: OwnNamed): string {
  if (name !== undefined) return `typed|${plainWord(name)}`;
  if (named === undefined) return `option|${option ?? ''}`;
  if ('name' in named) return `named|${named.name}`;
  return ['named', named.of, named.part, named.size, named.cores].filter(Boolean).join('|');
}

/** A person's own item as a thing: by its typed name, else by the one the design or our list gave it. */
export const ownItemKeyOf = (own: OwnNamed): string =>
  `own/${ownCalled(own)}|${plainWord(own.unit)}`.slice(0, BOUGHT_KEY_MAX);

/** What is said of a thing beside its count; `null` for what is not said. Amounts and percents are decimal text. */
export interface BoughtTerms {
  /** Before tax. */
  readonly rate: string | null;
  readonly taxPct: string | null;
  readonly supplier: string | null;
}

export const BOUGHT_FIELDS = [
  'rate',
  'taxPct',
  'supplier',
] as const satisfies readonly (keyof BoughtTerms)[];
export const NOTHING_SAID: BoughtTerms = { rate: null, taxPct: null, supplier: null };

/** What stands for a thing: what a person typed for this design, and what the company saved. */
export interface StandingTerms {
  readonly design: BoughtTerms;
  readonly saved: BoughtTerms;
}
export const NOTHING_STANDS: StandingTerms = { design: NOTHING_SAID, saved: NOTHING_SAID };

/** Whether two texts say one thing: "24", "24.00" and "24.000" are one amount. A supplier is a word. */
export const sameTerm = (field: keyof BoughtTerms, a: string | null, b: string | null): boolean =>
  a === b || (field !== 'supplier' && a !== null && b !== null && Number(a) === Number(b));

/** All that is known of a thing: what stands, and the tax it starts on. */
export interface KnownTerms extends StandingTerms {
  /** The market's. */
  readonly startTaxPct: string | null;
}

/** The design's own first, then the company's, then the start. */
export const termsThatCount = ({ design, saved, startTaxPct }: KnownTerms): BoughtTerms => ({
  rate: design.rate ?? saved.rate,
  taxPct: design.taxPct ?? saved.taxPct ?? startTaxPct,
  supplier: design.supplier ?? saved.supplier,
});

/** A line of the BOM as it is priced. */
export interface BoughtLine {
  /** The line's own key (`ShownLine`). */
  readonly key: string;
  readonly group: BomGroupName;
  readonly thing: BoughtThing;
  /** Which of the market's start values its tax has. */
  readonly tax: PurchaseKind;
  /** How many of `per` are bought: the kilos of a bar, as the line shows them. */
  readonly amount: number;
  readonly per: string;
  /** Its tick is on. */
  readonly counts: boolean;
}

export interface BoughtBom {
  /** Every line but those the design no longer has. */
  readonly lines: readonly BoughtLine[];
  /** The design's own lines, as nobody changed them; `null` where nobody did. */
  readonly design: readonly Pick<BoughtLine, 'thing' | 'amount'>[] | null;
}

/** The groups that are not the balance of system (BOS). */
const NOT_BOS: ReadonlySet<BomGroupName> = new Set(['panels', 'inverters', 'services']);
export const inBos = (group: BomGroupName): boolean => !NOT_BOS.has(group);
