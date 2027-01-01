'use client';
import { createContext, type ReactNode, useContext } from 'react';

/**
 * The address of each page a studio screen opens. The app around the studio owns its addresses, so
 * a screen asks for one by what it opens and never writes one itself.
 */
export interface StudioPaths {
  /** A design's own page; `fromProposals` when its way back leads to the proposals. */
  readonly design: (designId: string, fromProposals?: boolean) => string;
  /** The design opened on its *Result*. */
  readonly designResult: (designId: string) => string;
  readonly designSite: (designId: string, fromProposals?: boolean) => string;
  readonly proposals: string;
  /** `share` opens its share sheet on arrival. */
  readonly proposal: (proposalId: string, share?: boolean) => string;
  readonly proposalBuilder: (proposalId: string, step?: string) => string;
  /** The newest version's document, or the one named. */
  readonly proposalDocument: (proposalId: string, version?: number) => string;
  readonly proposalVersions: (proposalId: string) => string;
  readonly proposalLinks: (proposalId: string) => string;
  readonly branding: string;
}

/** The pages that the studio leads to and does not draw: the customer's lead, the project, the company's own. */
export interface ProductPaths {
  readonly home: string;
  readonly leads: string;
  readonly lead: (leadId: string) => string;
  /** The lead's page, opened on its *Mark won* sheet. */
  readonly leadWon: (leadId: string) => string;
  readonly project: (projectId: string) => string;
  readonly settings: string;
  readonly companyProfile: string;
  readonly billing: string;
}

/** Everything the studio's screens ask of the app around them. */
export interface StudioHost {
  readonly paths: StudioPaths;
  /**
   * `null` in the separate studio: these pages are in the product that opened it. A way back then
   * leads to the proposals, and an act that only opens such a page is not offered.
   */
  readonly product: ProductPaths | null;
  /** The browser key of the live maps; `undefined` means the maps draw their neutral grid. */
  readonly mapsKey: string | undefined;
}

const StudioHostContext = createContext<StudioHost | null>(null);

/** Mounted once by the app, around the studio's screens. `value` keeps its identity across renders. */
export function StudioHostProvider({
  value,
  children,
}: {
  value: StudioHost;
  children: ReactNode;
}) {
  return <StudioHostContext.Provider value={value}>{children}</StudioHostContext.Provider>;
}

export function useStudioHost(): StudioHost {
  const host = useContext(StudioHostContext);
  if (host === null) throw new Error('A studio screen is drawn outside its StudioHostProvider');
  return host;
}
