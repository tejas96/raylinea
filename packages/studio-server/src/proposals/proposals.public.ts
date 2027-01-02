/**
 * The proposals module's export surface (apps/api/CLAUDE.md §Local conventions): the module, and
 * what the customer's link, Mark won and the owner home read and write of a proposal — each
 * function on the CALLER's transaction, naming its tenant, so a customer's answer, the task it
 * raises and the proposal's status commit together.
 */
export {
  type DesignCompared,
  type ProposalDesigns,
  ProposalDesignsRegistry,
} from './proposals.designs.registry';
export { type FilledYield, ProposalsEnergyService } from './proposals.energy.service';
export { ProposalsForProductService } from './proposals.for-product.service';
export { type DesignSaid, ProposalsFromDesignService } from './proposals.from-design.service';
export { housePicturedOf, newestHouses } from './proposals.house.repository';
export {
  dealWasShared,
  proposalStatusesOf,
  recordAnswer,
  type ServedVersion,
  servedFigures,
  servedVersionOf,
  stampOpened,
  versionById,
} from './proposals.link.repository';
export { type ProposalLinks, ProposalLinksRegistry } from './proposals.links.repository';
export { ProposalsModule } from './proposals.module';
export {
  dealProposalsOf,
  siblingProposalOf,
  withdrawOfClosedDeal,
} from './proposals.of-deal.repository';
export { ProposalsPicturesService } from './proposals.pictures.service';
export {
  type AcceptedVersion,
  dealWon,
  type OpenProposalStageValue,
  openProposalStageValues,
  openProposalValues,
  type UnopenedProposal,
  unopenedProposals,
  type WonBasisOfLead,
  wonBasisOfLead,
} from './proposals.pipeline.repository';
export type { KeptPlane } from './proposals.plane-yield.reference.repository';
export { ProposalsPrintService } from './proposals.print.service';
export { ProposalsVersionsService } from './proposals.versions.service';
