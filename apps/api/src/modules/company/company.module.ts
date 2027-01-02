import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.public';
import { FileModule } from '../file/file.public';
import { MarketModule } from '../market/market.public';
import { CompanyAdminRepository } from './company.admin.repository';
import { CompanyController } from './company.controller';
import { CompanyHome } from './company.home';
import { CompanyService } from './company.service';
import { CompanyDownloadService } from './company-download.service';

@Module({
  imports: [AuthModule, FileModule, MarketModule],
  controllers: [CompanyController],
  providers: [CompanyAdminRepository, CompanyService, CompanyDownloadService, CompanyHome],
})
export class CompanyModule {}
