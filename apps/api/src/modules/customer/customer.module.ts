import { Module } from '@nestjs/common';
import { FileModule } from '../file/file.public';
import { MarketModule } from '../market/market.public';
import { PlaceModule } from '../place/place.public';
import { TaskModule } from '../task/task.public';
import { ConsentService } from './consent.service';
import { CustomerAdminRepository } from './customer.admin.repository';
import { CustomerClock } from './customer.clock';
import { CustomerController } from './customer.controller';
import { CustomerRecords } from './customer.records';
import { CustomerService } from './customer.service';
import { CustomerWriter } from './customer.writer';
import { DataRequestService } from './data-request.service';
import { LeadCompanies } from './lead.company';
import { LeadController } from './lead.controller';
import { LeadCreation } from './lead.creation';
import { LeadDates } from './lead.dates';
import { LeadFile } from './lead.file';
import { LeadGiving } from './lead.giving';
import { LeadHome } from './lead.home';
import { LeadLinks } from './lead.links';
import { LeadLists } from './lead.lists';
import { LeadMerge } from './lead.merge';
import { LeadReports } from './lead.reports';
import { LeadService } from './lead.service';
import { LeadTalks } from './lead.talks';
import { LeadWriter } from './lead.writer';
import { LeadBoardsService } from './lead-boards.service';
import { LeadImportController } from './lead-import.controller';
import { LeadImportGround } from './lead-import.ground';
import { LeadImportService } from './lead-import.service';
import { LeadImportSteps } from './lead-import.steps';
import { LeadListsService } from './lead-lists.service';
import { LeadRulesService } from './lead-rules.service';
import { LeadSetUpController } from './lead-set-up.controller';
import { LeadSetUpService } from './lead-set-up.service';
import { LeadStagesService } from './lead-stages.service';
import { PaperController } from './paper.controller';
import { PaperService } from './paper.service';
import { PaperLinkService } from './paper-link.service';
import { SiteService } from './site.service';
import { SitePins } from './site-pins';
import { TerritoryService } from './territory.service';
import { CustomerTimeline } from './timeline.service';

/** Customers and the sales to them, from the first call to the offer. */
@Module({
  imports: [FileModule, MarketModule, PlaceModule, TaskModule],
  controllers: [
    CustomerController,
    LeadController,
    LeadImportController,
    LeadSetUpController,
    PaperController,
  ],
  providers: [
    ConsentService,
    CustomerAdminRepository,
    CustomerClock,
    CustomerRecords,
    CustomerService,
    CustomerTimeline,
    CustomerWriter,
    DataRequestService,
    LeadBoardsService,
    LeadCompanies,
    LeadCreation,
    LeadDates,
    LeadFile,
    LeadGiving,
    LeadHome,
    LeadImportGround,
    LeadImportService,
    LeadImportSteps,
    LeadLinks,
    LeadLists,
    LeadListsService,
    LeadMerge,
    LeadReports,
    LeadRulesService,
    LeadService,
    LeadSetUpService,
    LeadStagesService,
    LeadTalks,
    LeadWriter,
    PaperLinkService,
    PaperService,
    SitePins,
    SiteService,
    TerritoryService,
  ],
  exports: [LeadCompanies, LeadCreation, LeadWriter],
})
export class CustomerModule {}
