import type { ProposalDocument } from '@raylinea/contracts';
import type {
  House3dFile,
  HousePicture,
  ProposalVersionSnapshot,
  SunPicture,
} from '@raylinea/domain';

/** Short-lived addresses of what a design's house is shown in: its pictures, the sun on it, its 3D; `null` where it has none. */
export interface HouseAddresses {
  readonly houseUrls: Readonly<Record<HousePicture, string>> | null;
  readonly sunUrls: Readonly<Record<SunPicture, string>> | null;
  /** `null` too where a person switched its 3D off: nothing of it is handed out. */
  readonly house3dUrls: Readonly<Record<House3dFile, string>> | null;
}

export interface CustomersLink {
  /** The link that the code on this paper opens; `null` where the reader gets none. */
  readonly customerLink: string | null;
}

/** What a document says of the design it was made from, as the wire carries it. */
export function fromDesignWire(
  design: ProposalVersionSnapshot['design'],
  { houseUrls, sunUrls, house3dUrls, customerLink }: HouseAddresses & CustomersLink,
): ProposalDocument['fromDesign'] {
  if (design === null) return null;
  const { version, extras, house, sun, house3d } = design;
  return {
    ...{ version, extras: [...extras] },
    house: house &&
      houseUrls && { ...houseUrls, onCover: house.onCover, googleMap: house.googleMap },
    sun: sun &&
      sunUrls && {
        facts: { ...sun.facts, from: [...sun.facts.from] },
        ...{ pictures: sunUrls, googleMap: sun.googleMap },
      },
    house3d: house3d && {
      ...{ shown: house3d.shown, googleMap: house3d.googleMap },
      files: house3d.shown ? house3dUrls : null,
      link: house3d.shown ? customerLink : null,
    },
  };
}
