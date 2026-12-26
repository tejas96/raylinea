'use client';
import { LeaveGuardProvider, type StudioHost, StudioHostProvider } from '@raylinea/studio/host';
import { useRouter } from 'next/navigation';
import { type ReactNode, useMemo } from 'react';
import { GOOGLE_MAPS_KEY } from '../../lib/env';
import { designPath, designSitePath, LEADS_PATH, leadPath, PROPOSALS_PATH } from './paths';

/** What this app lends the studio: its router, as the moves off a design's page, and its map key. */
export function DesignsHost({ children }: { children: ReactNode }) {
  const router = useRouter();
  const host = useMemo<StudioHost>(
    () => ({
      mapsKey: GOOGLE_MAPS_KEY,
      moves: {
        toHome: () => router.push('/'),
        toLeads: () => router.push(LEADS_PATH),
        toProposals: () => router.push(PROPOSALS_PATH),
        toLead: (leadId) => router.push(leadPath(leadId)),
        toDesign: (designId, fromProposals) => router.replace(designPath(designId, fromProposals)),
        toSiteDetails: (designId, fromProposals) =>
          router.push(designSitePath(designId, fromProposals)),
        swapToSiteDetails: (designId, fromProposals) =>
          router.replace(designSitePath(designId, fromProposals)),
      },
    }),
    [router],
  );
  return (
    <StudioHostProvider value={host}>
      <LeaveGuardProvider>{children}</LeaveGuardProvider>
    </StudioHostProvider>
  );
}
