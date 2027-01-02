'use client';
import type { FrameExit } from '@raylinea/contracts';
import { useLeaveHold } from '@raylinea/ui/web';
import { useRouter } from 'next/navigation';
import { createContext, type ReactNode, useContext } from 'react';
import { leaveApp } from './product-leave';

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
}

/** The pages that the studio leads to and does not draw: the customer's lead, the project, the company's own. */
export interface ProductPaths {
  readonly home: string;
  readonly leads: string;
  readonly lead: (leadId: string) => string;
  /** The lead's page, opened on its *Mark won* sheet. */
  readonly leadWon: (leadId: string) => string;
  readonly project: (projectId: string) => string;
  readonly companyProfile: string;
  readonly billing: string;
}

/** Everything the studio's screens ask of the app around them. */
export interface StudioHost {
  readonly paths: StudioPaths;
  /**
   * `null` in the separate studio: these pages are in the product that opened it, and an act that only
   * opens such a page is not offered.
   */
  readonly product: ProductPaths | null;
  /** Hands the person back to a product that has no address here; `null` where none takes them. */
  readonly leave: ((exit: FrameExit) => void) | null;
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

/**
 * The ways out of the studio: the app's own pages, else the product around the page, else the proposals,
 * which every app has.
 */
export function useWayOut() {
  const router = useRouter();
  const { paths, product, leave } = useStudioHost();
  const holdOf = useLeaveHold();
  const out = (page: string | undefined, exit: FrameExit) => {
    if (page !== undefined) router.push(page);
    else if (leave !== null) void leaveApp(holdOf, () => leave(exit));
    else router.push(paths.proposals);
  };
  return {
    toHome: () => out(product?.home, { to: 'home' }),
    toLeads: () => out(product?.leads, { to: 'home' }),
    toLead: (leadId: string) => out(product?.lead(leadId), { to: 'deal', dealId: leadId }),
  };
}

/**
 * Whether the way back of a page leads to the proposals: they opened it, or nobody else here takes the
 * person. Its words say so then, in place of the customer's name.
 */
export function useBackToProposals(opened: boolean): boolean {
  const { product, leave } = useStudioHost();
  return opened || (product === null && leave === null);
}
