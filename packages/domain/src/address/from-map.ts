import type { AddressPack } from './pack';
import type { Address } from './rules';

/** A place as a map service tells it, by the names that they all know. */
export interface MapPlace {
  /** A house or a hall that has a name of its own. */
  readonly name?: string;
  readonly houseNumber?: string;
  readonly street?: string;
  readonly quarter?: string;
  readonly city?: string;
  readonly district?: string;
  readonly county?: string;
  readonly region?: string;
  readonly postCode?: string;
}

const joined = (parts: readonly (string | undefined)[], between = ' ') =>
  parts.filter((part) => part !== undefined && part !== '').join(between);

/** The same place in the boxes of the market's own form. What the form has no box for is left out. */
export function addressFromMap(pack: AddressPack, place: MapPlace): Address {
  const { name, houseNumber, street, quarter, city, district, county, postCode } = place;
  const has = (part: string) => pack.parts.some((each) => each.name === part);
  const region = place.region?.toLowerCase();
  const values: Record<string, string | undefined> = {
    premise: joined([houseNumber, name], ', '),
    houseNumber,
    // Where the form keeps the number with the street, it stands in front.
    street: has('houseNumber') || has('premise') ? street : joined([houseNumber, street]),
    area: quarter,
    city,
    district: district ?? county,
    county,
    region: pack.regions.find((each) => each.name.toLowerCase() === region)?.code,
    postCode,
    line1: joined([name, joined([houseNumber, street])], ', '),
    line2: quarter,
    line3: joined([city, postCode]),
    line4: place.region,
  };
  return Object.fromEntries(
    Object.entries(values).filter(
      (entry): entry is [string, string] => has(entry[0]) && Boolean(entry[1]),
    ),
  );
}
