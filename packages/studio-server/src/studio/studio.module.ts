import { Module, type Provider } from '@nestjs/common';
import { ROOF_DATA_PORT } from '@raylinea/contracts';
import { ENV } from '@raylinea/server/env';
import { FileModule } from '@raylinea/server/file';
import { PinoLogger } from 'nestjs-pino';
import { CatalogModule } from '../catalog/catalog.public';
import { DealModule } from '../deal/deal.public';
import { ProposalsModule } from '../proposals/proposals.public';
import { SettingsModule } from '../settings/settings.public';
import {
  AbsentBuildingOutlines,
  OverpassBuildingOutlines,
} from './internal/building-outline.overpass';
import { PvgisFarHorizon } from './internal/far-horizon.pvgis';
import { PLACE_SOURCE } from './internal/place-source';
import { AbsentPlaceSource } from './internal/place-source.absent';
import { GooglePlaceSource } from './internal/place-source.google';
import { MemoryPlaceSource } from './internal/place-source.memory';
import { AbsentRoofData } from './internal/roof-data.absent';
import { GoogleRoofData } from './internal/roof-data.google';
import { MemoryRoofData } from './internal/roof-data.memory';
import { BUILDING_OUTLINE_SOURCE, FAR_HORIZON_SOURCE } from './internal/site-surrounds';
import { MemoryBuildingOutlines, MemoryFarHorizon } from './internal/site-surrounds.memory';
import { SKY_GROUND_SOURCE } from './internal/sky-ground-source';
import { AbsentSkyGroundSource } from './internal/sky-ground-source.absent';
import { GoogleSkyGroundSource } from './internal/sky-ground-source.google';
import { MemorySkyGroundSource } from './internal/sky-ground-source.memory';
import { SKY_PICTURE_SOURCE } from './internal/sky-picture-source';
import { AbsentSkyPictureSource } from './internal/sky-picture-source.absent';
import { GoogleSkyPictureSource } from './internal/sky-picture-source.google';
import { MemorySkyPictureSource } from './internal/sky-picture-source.memory';
import { type StationSkipped, WEATHER_SOURCES } from './internal/weather-source';
import { CopernicusHeights } from './internal/weather-source.copernicus';
import { MeteostatWeather } from './internal/weather-source.meteostat';
import { NasaPowerWeather } from './internal/weather-source.nasa-power';
import { NoaaWeather } from './internal/weather-source.noaa';
import { NoaaFarWeather } from './internal/weather-source.noaa-far';
import { UsgsWeather } from './internal/weather-source.usgs';
import { StudioBasisPaperController } from './studio.basis-paper.controller';
import { StudioBasisPaperRepository } from './studio.basis-paper.repository';
import { StudioBasisPaperService } from './studio.basis-paper.service';
import { StudioBomController } from './studio.bom.controller';
import { StudioBomCostService } from './studio.bom-cost.service';
import { StudioBomItemsRepository } from './studio.bom-items.repository';
import { StudioBomItemsService } from './studio.bom-items.service';
import { StudioBomPaperController } from './studio.bom-paper.controller';
import { StudioBomPaperRepository } from './studio.bom-paper.repository';
import { StudioBomPaperService } from './studio.bom-paper.service';
import { StudioBomPaperFilesService } from './studio.bom-paper-files.service';
import { StudioBomRatesRepository } from './studio.bom-rates.repository';
import { PlacesController, StudioController } from './studio.controller';
import { StudioDesignHouseRepository } from './studio.design-house.repository';
import { StudioDesignHouseService } from './studio.design-house.service';
import { StudioDesignProgramsController } from './studio.design-programs.controller';
import { StudioDesignProgramsRepository } from './studio.design-programs.repository';
import { StudioDesignProgramsService } from './studio.design-programs.service';
import { StudioDesignProposalController } from './studio.design-proposal.controller';
import { StudioDesignProposalRepository } from './studio.design-proposal.repository';
import { StudioDesignProposalService } from './studio.design-proposal.service';
import { StudioDesignSignController } from './studio.design-sign.controller';
import { StudioDesignSignRepository } from './studio.design-sign.repository';
import { StudioDesignSignService } from './studio.design-sign.service';
import { StudioDesignStageController } from './studio.design-stage.controller';
import { StudioDesignStageRepository } from './studio.design-stage.repository';
import { StudioDesignStageService } from './studio.design-stage.service';
import { StudioDesignViewsRepository } from './studio.design-views.repository';
import { StudioDesignViewsService } from './studio.design-views.service';
import { StudioDocumentRepository } from './studio.document.repository';
import { StudioDocumentService } from './studio.document.service';
import { StudioDrawingsPaperController } from './studio.drawings-paper.controller';
import { StudioDrawingsPaperRepository } from './studio.drawings-paper.repository';
import { StudioDrawingsPaperService } from './studio.drawings-paper.service';
import { StudioEnergyPaperController } from './studio.energy-paper.controller';
import { StudioEnergyPaperRepository } from './studio.energy-paper.repository';
import { StudioEnergyPaperService } from './studio.energy-paper.service';
import { StudioEnergyStartController } from './studio.energy-start.controller';
import { StudioEnergyStartRepository } from './studio.energy-start.repository';
import { StudioEnergyStartService } from './studio.energy-start.service';
import { StudioForProductRepository } from './studio.for-product.repository';
import { StudioForProductService } from './studio.for-product.service';
import { StudioHandoverPaperController } from './studio.handover-paper.controller';
import { StudioHandoverPaperRepository } from './studio.handover-paper.repository';
import { StudioHandoverPaperService } from './studio.handover-paper.service';
import { StudioPaperActivityRegistration } from './studio.paper.activities';
import { StudioPaperRepository } from './studio.paper.repository';
import { StudioPaperService } from './studio.paper.service';
import { StudioPaperFilesService } from './studio.paper-files.service';
import { StudioPaperPrintAdminRepository } from './studio.paper-print.admin.repository';
import { StudioPaperSetController } from './studio.paper-set.controller';
import { StudioPaperSetService } from './studio.paper-set.service';
import { StudioPictureActivityRegistration } from './studio.picture.activities';
import { StudioPictureRepository } from './studio.picture.repository';
import { StudioPictureService } from './studio.picture.service';
import { StudioPictureReadRepository } from './studio.picture-read.repository';
import { StudioPlacesService } from './studio.places.service';
import { StudioRepository } from './studio.repository';
import { StudioRoofPaperController } from './studio.roof-paper.controller';
import { StudioRoofPaperRepository } from './studio.roof-paper.repository';
import { StudioRoofPaperService } from './studio.roof-paper.service';
import { StudioService } from './studio.service';
import { StudioSetFileService } from './studio.set-file.service';
import { StudioSignPapersService } from './studio.sign-papers.service';
import { StudioSignedFileService } from './studio.signed-file.service';
import { StudioSiteDataRepository } from './studio.site-data.repository';
import { StudioSiteDataService } from './studio.site-data.service';
import { StudioSiteSources } from './studio.site-sources.service';
import { StudioSteelCostService } from './studio.steel-cost.service';
import { StudioSteelFramesController } from './studio.steel-frames.controller';
import { StudioSteelFramesRepository } from './studio.steel-frames.repository';
import { StudioSteelFramesService } from './studio.steel-frames.service';
import { StudioSunYieldService } from './studio.sun-yield.service';
import { StudioWeatherActivityRegistration } from './studio.weather.activities';
import { StudioWeatherAdminRepository } from './studio.weather.admin.repository';
import { StudioWeatherReferenceRepository } from './studio.weather.reference.repository';
import { StudioWeatherService } from './studio.weather.service';
import { StudioWritesRepository } from './studio.writes.repository';

/**
 * The map service a site's place is found with. Under TEST the memory source stands in — a suite
 * must never reach a third party. Elsewhere it is Google where the server key is set, and absent
 * where it is not: the search then answers that it is not available.
 */
const placeSourceProvider: Provider = {
  provide: PLACE_SOURCE,
  useFactory: () => {
    if (ENV.NODE_ENV === 'test') return new MemoryPlaceSource();
    const key = ENV.GOOGLE_MAPS_API_KEY;
    return key === undefined ? new AbsentPlaceSource() : new GooglePlaceSource(key);
  },
};

/**
 * Where the studio's sky picture comes from. Under TEST the memory source stands in — a suite must
 * never reach a third party. Elsewhere, development included, it is Google's Static Maps on the
 * server key, and absent where there is no key: the studio then says so and opens on its grid.
 */
const skyPictureSourceProvider: Provider = {
  provide: SKY_PICTURE_SOURCE,
  useFactory: () => {
    if (ENV.NODE_ENV === 'test') return new MemorySkyPictureSource();
    const key = ENV.GOOGLE_MAPS_API_KEY;
    return key === undefined
      ? new AbsentSkyPictureSource()
      : new GoogleSkyPictureSource(key, ENV.GOOGLE_MAPS_SIGNING_SECRET);
  },
};

/**
 * Where the studio's ground plan comes from. Under TEST the memory source stands in. Elsewhere it
 * is Google, which needs both keys: the server key makes the tile session, and the browser key —
 * locked to our sites in Google's console — goes into every address the browser loads. Without
 * either it is absent and the studio falls back to the sky picture route.
 */
const skyGroundSourceProvider: Provider = {
  provide: SKY_GROUND_SOURCE,
  useFactory: () => {
    if (ENV.NODE_ENV === 'test') return new MemorySkyGroundSource();
    const serverKey = ENV.GOOGLE_MAPS_API_KEY;
    const browserKey = ENV.GOOGLE_MAPS_BROWSER_KEY;
    return serverKey === undefined || browserKey === undefined
      ? new AbsentSkyGroundSource()
      : new GoogleSkyGroundSource(serverKey, browserKey, ENV.GOOGLE_MAPS_SIGNING_SECRET);
  },
};

/**
 * Where a site's heights and roof faces come from. Under TEST the memory
 * source stands in. Elsewhere it is Google's Solar API on the server key, and absent where there
 * is no key: the studio then says so and asks how many floors.
 */
const roofDataProvider: Provider = {
  provide: ROOF_DATA_PORT,
  useFactory: () => {
    if (ENV.NODE_ENV === 'test') return new MemoryRoofData();
    const key = ENV.GOOGLE_MAPS_API_KEY;
    return key === undefined ? new AbsentRoofData() : new GoogleRoofData(key);
  },
};

/** The far hills round a site: PVGIS, free and keyless; the memory one under TEST. */
const farHorizonProvider: Provider = {
  provide: FAR_HORIZON_SOURCE,
  useFactory: () => (ENV.NODE_ENV === 'test' ? new MemoryFarHorizon() : new PvgisFarHorizon()),
};

/**
 * The weather's outside sources: all free and keyless, so every environment asks them;
 * none under TEST, where every outside fact is then unknown. A station a source lists but holds no
 * file for is left out of its answer and logged here.
 */
const weatherSourcesProvider: Provider = {
  provide: WEATHER_SOURCES,
  useFactory: (logger: PinoLogger) => {
    if (ENV.NODE_ENV === 'test') return [];
    const skipped: StationSkipped = (station) =>
      logger.warn(station, 'a weather station has no file at its source: it is left out');
    return [
      new NasaPowerWeather(),
      new NoaaWeather(skipped),
      new MeteostatWeather(skipped),
      new UsgsWeather(),
      new NoaaFarWeather(skipped),
      new CopernicusHeights(),
    ];
  },
  inject: [PinoLogger],
};

/** The public Overpass server: development's alone, as it is not for commercial use. */
const PUBLIC_OVERPASS = 'https://overpass-api.de/api/interpreter';

/**
 * OpenStreetMap's outlines where Google has no height map: the Overpass host `OVERPASS_URL` names;
 * unset, the public server in development and none in production.
 */
const buildingOutlineProvider: Provider = {
  provide: BUILDING_OUTLINE_SOURCE,
  useFactory: () => {
    if (ENV.NODE_ENV === 'test') return new MemoryBuildingOutlines();
    const address =
      ENV.OVERPASS_URL ?? (ENV.NODE_ENV === 'development' ? PUBLIC_OVERPASS : undefined);
    return address === undefined
      ? new AbsentBuildingOutlines()
      : new OverpassBuildingOutlines(address);
  },
};

/**
 * The design studio as Raylinea hosts it: a deal's designs, the site details that
 * start one, the pictures of its own, the site's height data, and the
 * place search, and the company's own steel frames. It reaches the deal only through
 * `deal.public.ts`, and the price book and the catalog's prices only through the catalog's.
 */
@Module({
  imports: [SettingsModule, FileModule, DealModule, ProposalsModule, CatalogModule],
  controllers: [
    StudioController,
    StudioBomController,
    StudioBomPaperController,
    StudioDesignProposalController,
    StudioDesignSignController,
    StudioDesignStageController,
    StudioDrawingsPaperController,
    StudioDesignProgramsController,
    StudioEnergyPaperController,
    StudioBasisPaperController,
    StudioHandoverPaperController,
    StudioRoofPaperController,
    StudioPaperSetController,
    StudioEnergyStartController,
    PlacesController,
    StudioSteelFramesController,
  ],
  providers: [
    buildingOutlineProvider,
    farHorizonProvider,
    placeSourceProvider,
    roofDataProvider,
    skyGroundSourceProvider,
    skyPictureSourceProvider,
    StudioBomCostService,
    StudioBomItemsRepository,
    StudioBomItemsService,
    StudioBomPaperFilesService,
    StudioBomPaperRepository,
    StudioBomPaperService,
    StudioBomRatesRepository,
    StudioDesignHouseRepository,
    StudioDesignHouseService,
    StudioDesignViewsRepository,
    StudioDesignViewsService,
    StudioDesignProposalRepository,
    StudioDesignProposalService,
    StudioDesignSignRepository,
    StudioDesignSignService,
    StudioDesignStageRepository,
    StudioDesignStageService,
    StudioDocumentRepository,
    StudioDocumentService,
    StudioDrawingsPaperRepository,
    StudioDesignProgramsRepository,
    StudioDesignProgramsService,
    StudioDrawingsPaperService,
    StudioSignPapersService,
    StudioEnergyPaperRepository,
    StudioEnergyPaperService,
    StudioBasisPaperRepository,
    StudioHandoverPaperRepository,
    StudioBasisPaperService,
    StudioHandoverPaperService,
    StudioRoofPaperRepository,
    StudioRoofPaperService,
    StudioSignedFileService,
    StudioEnergyStartRepository,
    StudioEnergyStartService,
    StudioForProductRepository,
    StudioForProductService,
    StudioPaperActivityRegistration,
    StudioPaperFilesService,
    StudioPaperPrintAdminRepository,
    StudioPaperRepository,
    StudioPaperService,
    StudioPaperSetService,
    StudioSetFileService,
    StudioPictureActivityRegistration,
    StudioPictureReadRepository,
    StudioPictureRepository,
    StudioPictureService,
    StudioPlacesService,
    StudioRepository,
    StudioService,
    StudioSiteDataRepository,
    StudioSiteDataService,
    StudioSiteSources,
    StudioSteelCostService,
    StudioSteelFramesRepository,
    StudioSteelFramesService,
    StudioSunYieldService,
    StudioWeatherActivityRegistration,
    StudioWeatherAdminRepository,
    StudioWeatherReferenceRepository,
    StudioWeatherService,
    StudioWritesRepository,
    weatherSourcesProvider,
  ],
  exports: [StudioForProductService, StudioService],
})
export class StudioModule {}
