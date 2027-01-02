import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import {
  CLOCK_EVERY,
  type ClockActivities,
  type ClockEvery,
  type ClockStep,
  clockScheduleId,
  clockWorkflow,
} from '@raylinea/contracts/workflows';
import { PinoLogger } from 'nestjs-pino';
import { TemporalActivityHost } from '../temporal/temporal.activity-host';
import { type ClockJob, ClockJobs } from './clock-jobs';

const INTERVALS = { minute: '1 minute', hour: '1 hour', day: '1 day' } as const;

/** How many companies one step takes: few enough to finish well inside its time. */
const COMPANIES_IN_STEP = 25;

/** The steps of `clock`, and its three schedules: one for each pace. */
@Injectable()
export class ClockActivityRegistration implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(TemporalActivityHost) private readonly host: TemporalActivityHost,
    @Inject(ClockJobs) private readonly jobs: ClockJobs,
    @Inject(PinoLogger) private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(ClockActivityRegistration.name);
  }

  onModuleInit(): void {
    const activities: ClockActivities = {
      clockStepsDue: ({ every }) => this.stepsDue(every),
      runClockStep: (step) => this.runStep(step),
    };
    for (const every of CLOCK_EVERY) {
      this.host.register({
        taskQueue: clockWorkflow.taskQueue,
        activities,
        schedule: {
          id: clockScheduleId(every),
          workflow: clockWorkflow,
          input: { every },
          every: INTERVALS[every],
        },
      });
    }
  }

  private async stepsDue(every: ClockEvery): Promise<ClockStep[]> {
    const now = new Date();
    const steps = await Promise.all(
      this.jobs
        .all()
        .filter((job) => job.every === every)
        .map((job) => this.stepsOf(job, now)),
    );
    return steps.flat();
  }

  private async stepsOf(job: ClockJob, now: Date): Promise<ClockStep[]> {
    if ('sweep' in job) return [{ job: job.name, tenantIds: null }];
    const due = await job.due(now);
    const steps: ClockStep[] = [];
    for (let at = 0; at < due.length; at += COMPANIES_IN_STEP) {
      steps.push({ job: job.name, tenantIds: due.slice(at, at + COMPANIES_IN_STEP) });
    }
    return steps;
  }

  /** One company that fails is logged and holds up no other; it is due again in the next round. */
  private async runStep({ job: name, tenantIds }: ClockStep): Promise<void> {
    const job = this.jobs.named(name);
    if (job === undefined) return;
    const now = new Date();
    if ('sweep' in job) {
      await job.sweep(now);
      return;
    }
    for (const companyId of tenantIds ?? []) {
      try {
        await job.run(companyId, now);
      } catch (error) {
        this.logger.error({ err: error, job: name, companyId }, 'a job of the clock failed');
      }
    }
  }
}
