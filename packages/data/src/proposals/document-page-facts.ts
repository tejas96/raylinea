import type { DrawnSun, ProposalDocument, ShownHouse } from '@raylinea/contracts';
import type { ProvenanceTier } from '@raylinea/domain';

/** What a page prints that is not in the snapshot: the number, the date as text, the pictures. */
export interface ProposalPageFactsRead {
  readonly number?: string;
  readonly dateText: string;
  readonly logoSrc?: string;
  readonly coverSrc?: string;
  /** The house of its design in pictures. */
  readonly house?: ShownHouse;
  /** The sun on its panels. */
  readonly sun?: DrawnSun;
  readonly generationTier: ProvenanceTier;
}

/** `date` writes the day in the market's style and the reader's words (`useFormat().date`). */
export function proposalPageFactsOf(
  document: ProposalDocument,
  date: (value: string) => string,
): ProposalPageFactsRead {
  return {
    ...(document.number === null ? {} : { number: document.number }),
    dateText: date(document.date),
    ...(document.company.logoUrl === null ? {} : { logoSrc: document.company.logoUrl }),
    ...(document.company.coverPhotoUrl === null
      ? {}
      : { coverSrc: document.company.coverPhotoUrl }),
    // An api of before has no pictures of a house.
    ...(document.fromDesign?.house ? { house: document.fromDesign.house } : {}),
    ...(document.fromDesign?.sun ? { sun: document.fromDesign.sun } : {}),
    generationTier: document.generation?.tier ?? 'estimated',
  };
}
