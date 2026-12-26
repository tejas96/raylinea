import type { BomLineMoneyWire, BomSumWire } from '@raylinea/contracts';
import type { BomGroupName, BomOwn, BoughtTerms, Read, StandingTerms } from '@raylinea/domain';

/**
 * What the BOM costs to buy, for a person with the right to money. The server works out each figure; a rate
 * a person types is this design's, and the company's where the tick says so: every design with none of its
 * own follows that one, also an old one.
 */

/** Why a change of a rate is not saved; what was typed stands in its field meanwhile. */
export type BomRateTrouble =
  /** No answer came: no connection, or none in time. */
  | { readonly kind: 'offline' }
  | { readonly kind: 'failed' }
  /** The server will not take it, as for a lead that closed meanwhile: the same again helps nobody. */
  | { readonly kind: 'refused' }
  /** The price book has no room for one more rate: the design has it, and the company does not. */
  | { readonly kind: 'noRoom' }
  /** It was changed elsewhere first. */
  | {
      readonly kind: 'changed';
      readonly on: keyof StandingTerms;
      readonly field: keyof BoughtTerms;
      /** `null`: nobody knows who. */
      readonly by: string | null;
      /** What stands now; `null`: they took it away. */
      readonly to: string | null;
    };

/** What the company saved for a thing, beside the rate that counts here. */
export type BomSavedRate =
  | { readonly kind: 'none' }
  /** The one that counts. */
  | { readonly kind: 'same' }
  | { readonly kind: 'other'; readonly rate: string };

/** What a line costs to buy, beside its count. */
export interface BomLineMoney {
  /** What its rate is for: a metre, a kilo of a bar, a roll. */
  readonly per: string;
  /** What counts; `null` until the server answered for this thing. */
  readonly terms: BoughtTerms | null;
  /** What stands in the fields of its card: what counts, and over it a change that is on its way or not saved. */
  readonly typed: BoughtTerms;
  readonly saved: BomSavedRate;
  /** *Save for all designs* is on; `null`: the company has all that is typed, and no such tick stands. */
  readonly keeps: boolean | null;
  readonly trouble: BomRateTrouble | null;
  /** The tax stands on the market's start value for an inverter, which a tax person must look at. */
  readonly askTax: boolean;
  /** `null`: it has no rate, it is not bought, or its sums are not here. */
  readonly cost: BomLineMoneyWire['cost'];
}

/** Why no price is here. `retry`: `null` where another ask helps nobody, or goes out by itself. */
export interface BomPricesTrouble {
  readonly kind: 'offline' | 'failed' | 'too_large';
  readonly retry: (() => void) | null;
}

/** The sums of the counts in sight. */
export interface BomSums {
  readonly all: BomSumWire;
  readonly bos: BomSumWire | null;
  readonly groups: ReadonlyMap<string, BomSumWire>;
  /** Lines with an amount and no tax. */
  readonly taxMissing: number;
  /** What the changes by hand add; `less`: what they take off. */
  readonly changes: { readonly less: boolean; readonly amount: string } | null;
}

export interface BomMoney {
  readonly designId: string;
  /** Never of other counts than the ones in sight: until they are here, none is. */
  readonly sums: Read<BomSums>;
  /** `null`: the prices are here, or on their way. */
  readonly trouble: BomPricesTrouble | null;
  /** By the key of the line; a line the design no longer has is not in it. */
  readonly lines: ReadonlyMap<string, BomLineMoney>;
  /** The person may type a rate. */
  readonly mayType: boolean;
  readonly tax: { readonly name: string; readonly rates: readonly string[] };
  readonly suppliers: readonly string[];
  /** The groups of the balance of system: all but the panels, the inverters and the services. */
  readonly bosGroups: ReadonlySet<BomGroupName>;
  /** Not one line has a rate yet. */
  readonly none: boolean;
  /** The lines that are bought and have no rate. */
  readonly missing: number;
  /** The lines with a change that is not saved. */
  readonly unsaved: number;
  /** A rate was typed since the design opened, which no Undo takes back. */
  readonly typed: boolean;
}

/** What a person says of a thing; a key left out stays as it is, `null` goes back to what the company saved. */
export interface BomSaid {
  readonly rate?: number | null;
  readonly taxPct?: number | null;
  readonly supplier?: string | null;
}

/** The words of a new version of the price book, which a saved rate of steel makes. */
export interface BookWords {
  readonly rate: string;
  readonly note: string;
}

/** What goes with a new item: its rate, and whether every new design has it. */
export interface BomPriced {
  readonly said: BomSaid;
  /** Saved for all designs too. */
  readonly keeps: boolean;
  /** What was known of it as it was typed; `null`: nothing of it was in sight. */
  readonly seen: StandingTerms | null;
  readonly book: BookWords;
}

/** The first line with no rate, or with a change that is not saved. */
export type BomFind = 'missing' | 'unsaved';

export interface BomRateMoves {
  /** A field of the card is in hand, and keeps the figure it shows. `twin`: as in `say`. */
  readonly enterField: (key: string, twin?: string) => void;
  readonly leaveField: () => void;
  /** A field of the card is left. `twin`: the other cable, where the two are bought as one. */
  readonly say: (key: string, said: BomSaid, book: BookWords, twin?: string) => void;
  /** What was typed with an item in the form, where it went into a line that was there; its card stands open next. */
  readonly sayPriced: (key: string, priced: BomPriced) => void;
  /** The tick; what it holds is saved for all designs as the card closes. */
  readonly keepRate: (key: string, on: boolean, book: BookWords, twin?: string) => void;
  /** *Use it*: what another person saved. */
  readonly takeTheirs: (key: string) => void;
  /** *Keep mine*, or *Try again*: what was typed goes out again. */
  readonly sendAgain: (key: string) => void;
  /** The card of a line opens on its rate. */
  readonly openRate: (key: string) => void;
  /** The card of the first such line opens. */
  readonly find: (what: BomFind) => void;
  /** The card of the next line with no rate opens, after this one; past the last, the first. */
  readonly nextRate: (key: string) => void;
}

/** The items every new design has, and the names typed before; empty until they are read. */
export interface BomItems {
  readonly used: readonly {
    readonly name: string;
    readonly unit: string;
    readonly group: BomGroupName;
  }[];
  /** Whether every new design has the item. */
  readonly every: Read<(item: Pick<BomOwn, 'name' | 'named' | 'option' | 'unit'>) => boolean>;
  /** Why a change of what new designs have is not saved. `full`: a design holds no more of them. */
  readonly trouble: 'failed' | 'full' | null;
  /** The changes that failed go out again. */
  readonly again: () => void;
}
