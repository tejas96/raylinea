import { Module } from '@nestjs/common';
import { MyMembershipRepository } from './company.my-membership.repository';
import { CompanyOwnersRepository } from './company.owners.repository';
import { ProfileAdminRepository } from './company.profile.admin.repository';
import { CompanyRepository } from './company.repository';
import { CompanyService } from './company.service';

@Module({
  providers: [
    CompanyService,
    CompanyRepository,
    MyMembershipRepository,
    CompanyOwnersRepository,
    ProfileAdminRepository,
  ],
  exports: [CompanyService],
})
export class CompanyModule {}
