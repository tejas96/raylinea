import type { ProposalDocument } from '@raylinea/contracts';
import type { HousePicture, ProposalVersionSnapshot, SunPicture } from '@raylinea/domain';

/** Short-lived addresses of the pictures of a design's house, and of the sun on it; `null` where it has none. */
export interface HouseAddresses {
  readonly houseUrls: Readonly<Record<HousePicture, string>> | null;
  readonly sunUrls: Readonly<Record<SunPicture, string>> | null;
}

/** What a document says of the design it was made from, as the wire carries it. */
export function fromDesignWire(
  design: ProposalVersionSnapshot['design'],
  { houseUrls, sunUrls }: HouseAddresses,
): ProposalDocument['fromDesign'] {
  if (design === null) return null;
  const { version, extras, house, sun } = design;
  return {
    ...{ version, extras: [...extras] },
    house: house &&
      houseUrls && { ...houseUrls, onCover: house.onCover, googleMap: house.googleMap },
    sun: sun &&
      sunUrls && {
        facts: { ...sun.facts, from: [...sun.facts.from] },
        ...{ pictures: sunUrls, googleMap: sun.googleMap },
      },
  };
}
