/** How a proposal starts on a lead: four steps, or all eleven. */
export const PROPOSAL_START_MODES = ['quick', 'full'] as const;
export type ProposalStartMode = (typeof PROPOSAL_START_MODES)[number];
