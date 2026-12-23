import type { Certification, CertificationSchemesPack } from '../certification/pack';
import { holdsScheme, schemeBinds } from '../certification/schemes';
import type { MinorUnits } from '../money/minor-units';
import type { ComponentCategory } from '../proposals/component-category';
import type { SystemType } from '../proposals/system-type';
import type { DealSegment } from '../tenancy/segment';
import type { SubsidyPack } from './pack';

/**
 * The subsidy path's two rules that are not money: what it demands of the components on an
 * output, and whether a project must visit the claim stage. Both read the same declaration, so
 * a market that declares no subsidy answers "nothing" and "skippable" by construction
 * rather than by a caller remembering to check.
 */

/** A project the canonical incentive-claim stage is being judged for. */
export interface IncentiveProject {
  readonly segment: DealSegment;
  /** What the project actually carries — `subsidyAmount`'s answer. Zero is "no incentive". */
  readonly incentive: MinorUnits;
}

/**
 * Whether this market's incentive reaches this segment at all. The checklist's subsidy
 * row is seeded on this answer and omitted on its negation (a commercial deal in India); the projects module seeds it.
 */
export function isSubsidyAvailable(subsidy: SubsidyPack, segment: DealSegment): boolean {
  return subsidy.offered && subsidy.eligibility.segments.includes(segment);
}

/**
 * The size past which the incentive grows no more, in kW: the sum of the market's ladder
 * (`CapacitySlab`). `null` where the market offers none.
 */
export function incentiveCapKw(subsidy: SubsidyPack): number | null {
  return subsidy.offered ? subsidy.slabs.reduce((sum, slab) => sum + slab.kw, 0) : null;
}

/**
 * The scheme keys every component on a subsidy-path output must carry. The proposals module
 * fails the output naming the component and the scheme; a market declaring
 * no subsidy requires nothing, so the gate is dead there rather than absent.
 */
export function requiredSubsidySchemes(subsidy: SubsidyPack): readonly string[] {
  return subsidy.offered ? subsidy.eligibility.requiredSchemes : [];
}

/**
 * The schemes a component on a subsidy-path output does not hold. Empty
 * means it passes. The proposals Generate gate fails the output naming the component and these
 * schemes; the DECISION is here, so no module carries the rule.
 *
 * A market declaring no subsidy demands nothing, so every component passes there by
 * construction rather than by a caller remembering to skip the check.
 */
export function unmetSubsidySchemes(
  subsidy: SubsidyPack,
  held: readonly Certification[],
): readonly string[] {
  return requiredSubsidySchemes(subsidy).filter((scheme) => !holdsScheme(held, scheme));
}

/**
 * The schemes one line of a subsidy-path output does not hold, among those that bind its category:
 *a panel is read against DCR, and an inverter, a cable, an electrical or
 * a structure line against nothing the scheme does not bind.
 */
export function unmetSubsidySchemesOf(
  subsidy: SubsidyPack,
  certification: CertificationSchemesPack,
  line: { readonly category: ComponentCategory; readonly held: readonly Certification[] },
): readonly string[] {
  return unmetSubsidySchemes(subsidy, line.held).filter((scheme) =>
    schemeBinds(certification, scheme, line.category),
  );
}

/** A deal the incentive is being offered to at step 3. */
export interface IncentiveOffer {
  readonly segment: DealSegment;
  readonly systemType: SystemType;
}

/**
 * Whether the market's incentive is offered to this deal at all: its segment and its
 * system type are both ones the scheme reaches. Step 3's *incentive claimed* switch exists, and
 * starts on, exactly where this holds; elsewhere the incentive is not offered and is zero.
 */
export function isIncentiveOffered(subsidy: SubsidyPack, deal: IncentiveOffer): boolean {
  return (
    isSubsidyAvailable(subsidy, deal.segment) &&
    subsidy.offered &&
    subsidy.eligibility.systemTypes.includes(deal.systemType)
  );
}

/**
 * Whether the incentive-claim stage may be skipped. Skippable market-wide where the
 * pack declares no subsidy, for a project carrying no incentive whatever its segment,
 * and for the segments the pack names. A skipped stage stays in the chain — projects owns the
 * machine and never removes it.
 */
export function isIncentiveStageSkippable(
  subsidy: SubsidyPack,
  project: IncentiveProject,
): boolean {
  if (!subsidy.offered) return true;
  if (project.incentive === 0) return true;
  return subsidy.incentiveStage.skippableForSegments.includes(project.segment);
}
