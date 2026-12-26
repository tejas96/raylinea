import { DOOR_SEGMENT } from '@raylinea/domain';

/** The pages a design leads out to. */
export const LEADS_PATH = `/${DOOR_SEGMENT.leads}`;
export const PROPOSALS_PATH = `/${DOOR_SEGMENT.proposals}`;

/** One lead's page. */
export const leadPath = (leadId: string): string => `${LEADS_PATH}/${leadId}`;

/** Where a design's page was opened from, when not the lead: its way back goes there. */
export const FROM_PROPOSALS = 'proposals';

const fromQuery = (fromProposals: boolean) => (fromProposals ? `?from=${FROM_PROPOSALS}` : '');

/** A design's own page — where the studio opens; `fromProposals` when Proposals opened it. */
export const designPath = (designId: string, fromProposals = false): string =>
  `/designs/${designId}${fromQuery(fromProposals)}`;

/**
 * The Site details a design starts with; `fromProposals` when *With 3D design* on
 * the Proposals page made it, so its Cancel returns there.
 */
export const designSitePath = (designId: string, fromProposals = false): string =>
  `/designs/${designId}/site${fromQuery(fromProposals)}`;
