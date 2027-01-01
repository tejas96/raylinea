import { Module } from '@nestjs/common';
import { CompanyModule } from '@raylinea/server/company';
import { StudioCompanyController } from './company.controller';
import { CardPeople } from './company.people.repository';

@Module({
  imports: [CompanyModule],
  controllers: [StudioCompanyController],
  providers: [CardPeople],
})
export class StudioCompanyModule {}
