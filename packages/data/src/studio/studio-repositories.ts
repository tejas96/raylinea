import type { ApiClient } from '../client/client';
import { type BasisPaperRepository, createBasisPaperRepository } from './basis-paper-repository';
import { type BomPaperRepository, createBomPaperRepository } from './bom-paper-repository';
import { type BomRepository, createBomRepository } from './bom-repository';
import {
  createDesignProgramsRepository,
  type DesignProgramsRepository,
} from './design-programs-repository';
import {
  createDesignProposalRepository,
  type DesignProposalRepository,
} from './design-proposal-repository';
import { createDesignSignRepository, type DesignSignRepository } from './design-sign-repository';
import { createDesignStageRepository, type DesignStageRepository } from './design-stage-repository';
import {
  createDrawingsPaperRepository,
  type DrawingsPaperRepository,
} from './drawings-paper-repository';
import { createEnergyPaperRepository, type EnergyPaperRepository } from './energy-paper-repository';
import { createEnergyRepository, type EnergyRepository } from './energy-repository';
import {
  createHandoverPaperRepository,
  type HandoverPaperRepository,
} from './handover-paper-repository';
import { createPaperSetRepository, type PaperSetRepository } from './paper-set-repository';
import { createPlacesRepository, type PlacesRepository } from './places-repository';
import { createRoofPaperRepository, type RoofPaperRepository } from './roof-paper-repository';
import { createStudioRepository, type StudioRepository } from './studio-repository';

/** Every repository of the design studio, under the names that its screens ask for them by. */
export interface StudioRepositories {
  /** The designs of a lead. */
  studio: StudioRepository;
  /** What a design's BOM costs to buy, and the company's own items. */
  bom: BomRepository;
  energy: EnergyRepository;
  /** A design's BOM on paper, and the paper's files. */
  bomPaper: BomPaperRepository;
  /** A design's year on paper, and the paper's PDF. */
  energyPaper: EnergyPaperRepository;
  drawingsPaper: DrawingsPaperRepository;
  /** A design as files for other programs. */
  designPrograms: DesignProgramsRepository;
  /** What a design was worked out from, on paper. */
  basisPaper: BasisPaperRepository;
  /** What goes with a plant once it is built, on paper. */
  handoverPaper: HandoverPaperRepository;
  /** The roof certificates of a design, and their files. */
  roofPaper: RoofPaperRepository;
  /** Papers of a design that go to one reader in one PDF. */
  paperSet: PaperSetRepository;
  /** The two signs of a design, and who is asked for them. */
  designSign: DesignSignRepository;
  designStage: DesignStageRepository;
  designProposal: DesignProposalRepository;
  /** The search that finds a site's place. */
  places: PlacesRepository;
}

export const createStudioRepositories = (api: ApiClient): StudioRepositories => ({
  studio: createStudioRepository(api),
  bom: createBomRepository(api),
  energy: createEnergyRepository(api),
  bomPaper: createBomPaperRepository(api),
  energyPaper: createEnergyPaperRepository(api),
  drawingsPaper: createDrawingsPaperRepository(api),
  designPrograms: createDesignProgramsRepository(api),
  basisPaper: createBasisPaperRepository(api),
  handoverPaper: createHandoverPaperRepository(api),
  roofPaper: createRoofPaperRepository(api),
  paperSet: createPaperSetRepository(api),
  designSign: createDesignSignRepository(api),
  designStage: createDesignStageRepository(api),
  designProposal: createDesignProposalRepository(api),
  places: createPlacesRepository(api),
});
