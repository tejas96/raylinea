import 'reflect-metadata';
import { parseArgs } from 'node:util';
import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { type ClockJob, ClockJobs } from '../common/clock/clock-jobs';
import { ENV } from '../config/env';
import { CompanyAdminRepository } from '../modules/company/company.public';
import { redactCredentials } from './redact-credentials';

/**
 * `pnpm --filter @raylinea/worker nightly --company <id> --day <YYYY-MM-DD>`: what the clock does by the
 * hour and by the day, for one company and as if it were that day. So an operator repairs a night that
 * did not run, and what happens only after weeks can be seen now. In production only today is possible:
 * another day would delete what is not over yet.
 */
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

function asked(): { readonly companyId: string; readonly now: Date } {
  const { values } = parseArgs({
    options: { company: { type: 'string' }, day: { type: 'string' } },
  });
  const now = new Date();
  const [today = '', time = ''] = now.toISOString().split('T');
  const { company = '', day = today } = values;
  if (!UUID.test(company)) throw new Error('--company takes the id of one company');
  const then = new Date(`${day}T${time}`);
  if (!DAY.test(day) || Number.isNaN(+then)) throw new Error('--day takes a day: 2027-01-31');
  if (ENV.NODE_ENV === 'production' && day !== today) {
    throw new Error(`in production --day can only be today, ${today} (UTC)`);
  }
  return { companyId: company, now: then };
}

async function runFor(job: ClockJob, companyId: string, now: Date): Promise<string> {
  if ('sweep' in job) {
    if (job.sweepOne === undefined) return 'left out, it belongs to no company';
    await job.sweepOne(now, companyId);
    return 'ran';
  }
  if (!(await job.due(now)).includes(companyId)) return 'nothing due';
  await job.run(companyId, now);
  return 'ran';
}

async function main(): Promise<void> {
  const { companyId, now } = asked();
  // `abortOnError: false` hands a failed start to the handler below, which redacts it.
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: false,
    abortOnError: false,
  });
  try {
    if (!(await app.get(CompanyAdminRepository).isThere(companyId))) {
      throw new Error('this database has no company with that id');
    }
    console.log(`${companyId}, as if it were ${now.toISOString()}`);
    // The minute is no nightly work: it would send the reminders of weeks at once.
    const jobs = app
      .get(ClockJobs)
      .all()
      .filter(({ every }) => every !== 'minute');
    for (const job of jobs) console.log(`${job.name}: ${await runFor(job, companyId, now)}`);
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(redactCredentials(error instanceof Error ? error.message : String(error)));
  process.exit(1);
});
