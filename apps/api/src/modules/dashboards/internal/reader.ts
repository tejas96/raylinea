import { readsCompanyWide } from '@raylinea/domain';
import { type Reader, readerOf } from '@raylinea/server/auth/reader';
import type { Request } from 'express';
import { type ProjectReader, projectReaderOf } from '../../projects/projects.public';

export { COMPANY_REPORTS, readsCompanyWide } from '@raylinea/domain';

/** Who reads the dashboard: their leads' reach, their projects' reach, and whether company-wide. */
export interface DashboardReader {
  readonly leads: Reader;
  readonly projects: ProjectReader;
  readonly companyWide: boolean;
}

export function dashboardReaderOf(req: Request): DashboardReader {
  const leads = readerOf(req);
  return {
    leads,
    projects: projectReaderOf(req),
    companyWide: readsCompanyWide(leads.roles),
  };
}
