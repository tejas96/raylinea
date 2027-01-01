/** This cycle's proposal limit and the window it counts in. */
export interface ProposalAllowance {
  /** `null` where the plan sets no limit that a count can reach. */
  readonly limit: number | null;
  readonly from: Date;
  readonly resetsAt: Date;
}

/**
 * What a file or a proposal must ask of the company's plan. The product that sells the plans
 * answers it; this package knows no price, no plan and no subscription.
 */
export interface PlanLimits {
  /** Whether a new file would be taken now, asked by who would store one unasked. */
  takesUploads(tenantId: string, now: number): Promise<boolean>;
  /** Refuses an upload of a company that is over its storage. */
  refuseUploadOverStorage(tenantId: string): Promise<void>;
  proposalAllowance(tenantId: string, now: number): Promise<ProposalAllowance>;
}

/** Provided by one global module of the product, so each module that asks imports none of its own. */
export const PLAN_LIMITS = Symbol('PLAN_LIMITS');
