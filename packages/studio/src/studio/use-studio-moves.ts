'use client';
import { useRouter } from 'next/navigation';
import { useStudioHost } from '../host/studio-host';

/** The moves off a studio page: the router, over the app's own addresses. */
export function useStudioMoves() {
  const router = useRouter();
  const { paths, product } = useStudioHost();
  return {
    toHome: () => router.push(product?.home ?? paths.proposals),
    toLeads: () => router.push(product?.leads ?? paths.proposals),
    toProposals: () => router.push(paths.proposals),
    toLead: (leadId: string) => router.push(product?.lead(leadId) ?? paths.proposals),
    /** The design's own page, in place of the Site details that started it: Back skips the form. */
    toDesign: (designId: string, fromProposals = false) =>
      router.replace(paths.design(designId, fromProposals)),
    toSiteDetails: (designId: string, fromProposals = false) =>
      router.push(paths.designSite(designId, fromProposals)),
    /** Site details in place of the studio: its save or Cancel opens the studio again in its place. */
    swapToSiteDetails: (designId: string, fromProposals = false) =>
      router.replace(paths.designSite(designId, fromProposals)),
  };
}

export type StudioMoves = ReturnType<typeof useStudioMoves>;
