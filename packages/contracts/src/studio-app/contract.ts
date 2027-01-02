import { initContract } from '@ts-rest/core';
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
import { settingsInForceContract } from '../tenant-settings';
import { studioCardsContract } from './cards';
import { studioCompanyContract, studioUserContract } from './company';
import { studioDealsContract } from './deals';
import { studioReadsContract } from './reads';
import { studioSessionContract } from './session';

const c = initContract();

/** What a product's own server calls, with its secret key: `openapi/studio-product.json` is made from it. */
export const studioProductContract = c.router(
  { cards: studioCardsContract, reads: studioReadsContract },
  ROOT_OPTIONS,
);

/** What a person of a product is to the studio: beside the product's own calls, the other routes that only the studio's server has. */
const ownRouters = c.router(
  {
    company: studioCompanyContract,
    deals: studioDealsContract,
    session: studioSessionContract,
    user: studioUserContract,
  },
  ROOT_OPTIONS,
);

/** What every server of this repository mounts: of the company's settings, only the read of what is in force. */
const sharedRouters = c.router(
  {
    catalog: catalogContract,
    catalogImport: catalogImportContract,
    catalogReleases: catalogReleasesContract,
    file: fileContract,
    health: healthContract,
    marketPack: marketPackContract,
    priceBook: priceBookContract,
    settings: settingsInForceContract,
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

export type StudioAppContract = typeof studioProductContract &
  typeof ownRouters &
  typeof sharedRouters &
  typeof proposalRouters &
  typeof paperRouters &
  typeof designRouters;

/** Every route of the separate studio's server, and no other: a lead, a project or a bill is a 404 there. */
export const studioAppContract: StudioAppContract = {
  ...studioProductContract,
  ...ownRouters,
  ...sharedRouters,
  ...proposalRouters,
  ...paperRouters,
  ...designRouters,
};
