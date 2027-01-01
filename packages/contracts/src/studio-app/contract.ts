import { initContract } from '@ts-rest/core';
import { auditContract } from '../audit';
import { catalogContract } from '../catalog';
import { catalogImportContract } from '../catalog-import';
import { catalogReleasesContract } from '../catalog-releases';
import { customerLinksContract } from '../customer-link/links';
import { customerLinkPublicContract } from '../customer-link/public';
import { ROOT_OPTIONS } from '../error';
import { fileContract } from '../file';
import { healthContract } from '../health';
import { marketPackContract } from '../market';
import { priceBookContract } from '../price-book';
import { designProposalContract } from '../proposals/from-design';
import { proposalsContract } from '../proposals/proposals';
import { savedPartsContract } from '../proposals/saved-parts';
import {
  basisPaperContract,
  bomPaperContract,
  bomRatesContract,
  designProgramsContract,
  designSignContract,
  designStageContract,
  drawingsPaperContract,
  energyPaperContract,
  energyStartContract,
  handoverPaperContract,
  paperSetContract,
  placesContract,
  roofPaperContract,
  steelFramesContract,
  studioContract,
} from '../studio';
import { documentSettingsContract } from '../tenant-settings';
import { studioCardsContract } from './cards';
import { studioCompanyContract, studioUserContract } from './company';
import { studioDealsContract } from './deals';
import { studioSessionContract } from './session';

const c = initContract();

/** What a product and a person of it are to the studio: the routes that only its own server has. */
const ownRouters = c.router(
  {
    cards: studioCardsContract,
    company: studioCompanyContract,
    deals: studioDealsContract,
    session: studioSessionContract,
    user: studioUserContract,
  },
  ROOT_OPTIONS,
);

/** What every server of this repository mounts, beside the company's settings, catalog and prices. */
const sharedRouters = c.router(
  {
    audit: auditContract,
    catalog: catalogContract,
    catalogImport: catalogImportContract,
    catalogReleases: catalogReleasesContract,
    file: fileContract,
    health: healthContract,
    marketPack: marketPackContract,
    priceBook: priceBookContract,
    settings: documentSettingsContract,
  },
  ROOT_OPTIONS,
);

const proposalRouters = c.router(
  {
    customerLinkPublic: customerLinkPublicContract,
    customerLinks: customerLinksContract,
    designProposal: designProposalContract,
    proposals: proposalsContract,
    savedParts: savedPartsContract,
  },
  ROOT_OPTIONS,
);

const paperRouters = c.router(
  {
    basisPaper: basisPaperContract,
    bomPaper: bomPaperContract,
    designPrograms: designProgramsContract,
    drawingsPaper: drawingsPaperContract,
    energyPaper: energyPaperContract,
    handoverPaper: handoverPaperContract,
    paperSet: paperSetContract,
    roofPaper: roofPaperContract,
  },
  ROOT_OPTIONS,
);

const designRouters = c.router(
  {
    bomRates: bomRatesContract,
    designSign: designSignContract,
    designStage: designStageContract,
    energyStart: energyStartContract,
    places: placesContract,
    steelFrames: steelFramesContract,
    studio: studioContract,
  },
  ROOT_OPTIONS,
);

export type StudioAppContract = typeof ownRouters &
  typeof sharedRouters &
  typeof proposalRouters &
  typeof paperRouters &
  typeof designRouters;

/** Every route of the separate studio's server, and no other: a lead, a project or a bill is a 404 there. */
export const studioAppContract: StudioAppContract = {
  ...ownRouters,
  ...sharedRouters,
  ...proposalRouters,
  ...paperRouters,
  ...designRouters,
};
