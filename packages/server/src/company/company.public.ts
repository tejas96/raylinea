/** The company module's export surface: the module, its service, the row, and who says what people may do. */

export { attachCompanyPeople, type CompanyPeople } from '../db/company-people';
export { CompanyModule } from './company.module';
export { type TenantRow, tenantColumns } from './company.repository';
export { CompanyService } from './company.service';
