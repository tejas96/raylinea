import { DOOR_SEGMENT, type StepInHand } from '@raylinea/domain';
import type { StudioPaths } from './studio-host';

/**
 * The addresses of the studio's own pages, the same in each app that mounts it. A product opens them by
 * address too, so one changes only with a redirect from the old one.
 */
const PROPOSALS_PATH = `/${DOOR_SEGMENT.proposals}`;

/** One proposal's page after it is built; `share` opens its share sheet on arrival. */
export const proposalPath = (proposalId: string, share = false): string =>
  `${PROPOSALS_PATH}/${proposalId}${share ? '?share=1' : ''}`;

/**
 * The builder a draft, or a proposal's next version, is worked in; a step rides
 * `?step=`, so Back and forward walk the steps.
 */
export const proposalBuilderPath = (proposalId: string, step?: string): string =>
  `${proposalPath(proposalId)}/build${step === undefined ? '' : `?step=${encodeURIComponent(step)}`}`;

/** A proposal's document: its newest version, or the one named. */
export const proposalDocumentPath = (proposalId: string, version?: number): string =>
  `${proposalPath(proposalId)}/document${version === undefined ? '' : `?v=${version}`}`;

/** A proposal's versions. */
export const proposalVersionsPath = (proposalId: string): string =>
  `${proposalPath(proposalId)}/versions`;

/** A deal's named links. */
const proposalLinksPath = (proposalId: string): string => `${proposalPath(proposalId)}/links`;

/** Where a studio page was opened from, when not the lead: its way back goes there. */
export const SITE_DETAILS_FROM_PROPOSALS = 'proposals';

const fromQuery = (fromProposals: boolean) =>
  fromProposals ? `?from=${SITE_DETAILS_FROM_PROPOSALS}` : '';

/** A design's own page — where the studio opens; `fromProposals` when Proposals opened it. */
export const designPath = (designId: string, fromProposals = false): string =>
  `/designs/${designId}${fromQuery(fromProposals)}`;

const RESULT: StepInHand = 'result';
/** A design opened on its *Result* — where its proposal, its BOM and its price come from. */
const designResultPath = (designId: string): string => `${designPath(designId)}?step=${RESULT}`;

/**
 * The Site details a design starts with; `fromProposals` when *With 3D design* on
 * the Proposals page made it, so its Cancel returns there.
 */
export const designSitePath = (designId: string, fromProposals = false): string =>
  `/designs/${designId}/site${fromQuery(fromProposals)}`;

/** Those pages as `StudioHost` takes them, beside the app's own address of *Branding*. */
export const studioPaths = (branding: string): StudioPaths => ({
  design: designPath,
  designResult: designResultPath,
  designSite: designSitePath,
  proposals: PROPOSALS_PATH,
  proposal: proposalPath,
  proposalBuilder: proposalBuilderPath,
  proposalDocument: proposalDocumentPath,
  proposalVersions: proposalVersionsPath,
  proposalLinks: proposalLinksPath,
  branding,
});
