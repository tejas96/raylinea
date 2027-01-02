import type { PackLabel } from '../format/languages';

/** `pack.address`: the form a market's address is asked with, and the lines it is printed in. */

/** One box of the form. The same thing has the same `name` in every market: `postCode`, `city`, `region`. */
export interface AddressPart {
  /** The key its value is stored under. */
  readonly name: string;
  readonly label: PackLabel;
  /** A value as a person writes it, shown in the empty box. */
  readonly example: string;
  readonly isRequired: boolean;
  /** `false` for one that comes from the map and never from a person: a county. */
  readonly isAsked: boolean;
  /** `region` is chosen from `regions` and stored as its code. */
  readonly kind: 'text' | 'region';
  /** Whether a phone shows its number keys for it. */
  readonly isDigits: boolean;
  /** RegExp source of a well-formed value, or `null` for any text. */
  readonly pattern: string | null;
  /** The pattern in words, for a refusal. */
  readonly format: PackLabel | null;
}

/** A state, a Land. Its name is its own; where languages of the country write it differently, it is a word. */
export interface Region {
  /** The part of ISO 3166-2 after the country: `MH`, `BY`, `CA`. */
  readonly code: string;
  readonly name: string;
  /** The digits its offices use: the first two of a GSTIN, of a municipality key. `null` where none are. */
  readonly officeCode: string | null;
  /** The IANA zone of the whole region; `null` where it has several or the country has one. */
  readonly timeZone: string | null;
}

export interface AddressPack {
  /** In the order a person fills them in. */
  readonly parts: readonly AddressPart[];
  /**
   * The printed lines, as `{city}, {region} {postCode}`. What stands before a part is printed only with it.
   * `{region}` prints the code and `{regionName}` the name.
   */
  readonly printed: readonly string[];
  readonly regions: readonly Region[];
  /** Whether the names of the regions are words (`market.IN.region.MH`): written in several scripts. */
  readonly hasRegionWords: boolean;
  /** The language that people of a region write, where it is another than the market's first one. */
  readonly languageByRegion: Readonly<Record<string, string>>;
}

/** What a pack stored before this key is read with. */
export const NO_ADDRESS_FORM: AddressPack = {
  parts: [],
  printed: [],
  regions: [],
  hasRegionWords: false,
  languageByRegion: {},
};
