'use client';
import { createContext, type ReactNode, useContext } from 'react';
import { LeaveGuardProvider } from './leave-guard';

/** The moves off a studio page. Each host maps them to its own router and its own addresses. */
export interface StudioMoves {
  readonly toHome: () => void;
  readonly toLeads: () => void;
  readonly toProposals: () => void;
  readonly toLead: (leadId: string) => void;
  /** The design's own page, in place of the Site details that started it: Back skips the form. */
  readonly toDesign: (designId: string, fromProposals?: boolean) => void;
  readonly toSiteDetails: (designId: string, fromProposals?: boolean) => void;
  /** Site details in place of the studio: its save or Cancel opens the studio again in its place. */
  readonly swapToSiteDetails: (designId: string, fromProposals?: boolean) => void;
}

/** Everything the studio asks of the app around it. */
export interface StudioHost {
  readonly moves: StudioMoves;
  /** The browser key of the live maps; `undefined` means the maps draw their neutral grid. */
  readonly mapsKey: string | undefined;
}

const StudioHostContext = createContext<StudioHost | null>(null);

/**
 * Mounted once by the app, around the studio's screens, with the guard that asks before an unsaved
 * change is left. `value` keeps its identity across renders.
 */
export function StudioHostProvider({
  value,
  children,
}: {
  value: StudioHost;
  children: ReactNode;
}) {
  return (
    <StudioHostContext.Provider value={value}>
      <LeaveGuardProvider>{children}</LeaveGuardProvider>
    </StudioHostContext.Provider>
  );
}

export function useStudioHost(): StudioHost {
  const host = useContext(StudioHostContext);
  if (host === null) throw new Error('The studio is drawn outside its StudioHostProvider');
  return host;
}
