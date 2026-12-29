/**
 * The computation that produces a proposal's figures, by engine: a version pins the ones it was
 * generated under, and a change here reads every older unshared version as not current.
 */
export const PROPOSAL_ENGINES = { proposal: '1' } as const;
