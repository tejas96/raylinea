import { Injectable } from '@nestjs/common';
import type { ClockEvery } from '@raylinea/contracts/workflows';
import { Registry } from '../registry';

interface JobName {
  readonly name: string;
  readonly every: ClockEvery;
}

/** Work that comes due by time, company by company. */
export interface CompanyJob extends JobName {
  /** The companies with something due now: an admin repository's one read over all of them. */
  due(now: Date): Promise<readonly string[]>;
  /** It can run twice: make the second time change nothing. */
  run(companyId: string, now: Date): Promise<void>;
}

/** The same for what belongs to no company: old sessions, logins. */
export interface ProductJob extends JobName {
  sweep(now: Date): Promise<void>;
  /** The same for what belongs to one company alone, for a night that is run by hand. */
  sweepOne?(now: Date, companyId: string): Promise<void>;
}

export type ClockJob = CompanyJob | ProductJob;

/** The jobs of the clock. A module registers in `onModuleInit`. */
@Injectable()
export class ClockJobs extends Registry<ClockJob> {}
