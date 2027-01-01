import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import {
  BILLING_OVERAGE_SCHEDULE_ID,
  BILLING_RECONCILE_SCHEDULE_ID,
  BILLING_TIMERS_SCHEDULE_ID,
  type BillingOverageActivities,
  type BillingReconcileActivities,
  type BillingTimersActivities,
  billingOverageWorkflow,
  billingReconcileWorkflow,
  billingTimersWorkflow,
} from '@raylinea/contracts/workflows';
import { TemporalActivityHost } from '@raylinea/server/temporal/temporal.activity-host';
import { BillingService } from './billing.service';
import { OverageService } from './overage.service';
import { ReconcileService } from './reconcile.service';
import { RenewalService } from './renewal.service';

/** How often the timers run: the longest a due state waits to be recorded. */
const TIMERS_EVERY = '1 minute';

/** The reconcile's fixed product cadence. */
const RECONCILE_EVERY = '6 hours';

/** How often the overage sweep runs: a period is reckoned within an hour of settling. */
const OVERAGE_EVERY = '1 hour';

/**
 * The billing steps, registered with the step host: they run here, beside the subscription
 * tables. The worker's `billingTimers` workflow calls the timers' step through the `billing-timers`
 * schedule, and its `billingReconcile` workflow the reconcile's, page by page, through
 * `billing-reconcile` — on its own queue, so a slow gateway never holds back the timers — and
 * its `billingOverage` workflow the overage sweep's and the renewals', through `billing-overage`,
 * on its own queue too.
 */
@Injectable()
export class BillingActivityRegistration implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(TemporalActivityHost) private readonly host: TemporalActivityHost,
    @Inject(BillingService) private readonly billing: BillingService,
    @Inject(ReconcileService) private readonly reconcile: ReconcileService,
    @Inject(OverageService) private readonly overage: OverageService,
    @Inject(RenewalService) private readonly renewals: RenewalService,
  ) {}

  onModuleInit(): void {
    const timers: BillingTimersActivities = {
      advanceDueSubscriptions: () => this.billing.advanceDue(Date.now()),
    };
    this.host.register({
      taskQueue: billingTimersWorkflow.taskQueue,
      activities: timers,
      schedule: {
        id: BILLING_TIMERS_SCHEDULE_ID,
        workflow: billingTimersWorkflow,
        input: {},
        every: TIMERS_EVERY,
      },
    });
    const reconcile: BillingReconcileActivities = {
      reconcilePage: (after) => this.reconcile.reconcilePage(after, Date.now()),
    };
    this.host.register({
      taskQueue: billingReconcileWorkflow.taskQueue,
      activities: reconcile,
      schedule: {
        id: BILLING_RECONCILE_SCHEDULE_ID,
        workflow: billingReconcileWorkflow,
        input: {},
        every: RECONCILE_EVERY,
      },
    });
    const overage: BillingOverageActivities = {
      // The renewals come last, so a link carries the overage the same run reckoned.
      addDueOverage: async () => {
        const now = Date.now();
        const overage = await this.overage.addDue(now);
        return { ...overage, raised: await this.renewals.raiseDue(now) };
      },
    };
    this.host.register({
      taskQueue: billingOverageWorkflow.taskQueue,
      activities: overage,
      schedule: {
        id: BILLING_OVERAGE_SCHEDULE_ID,
        workflow: billingOverageWorkflow,
        input: {},
        every: OVERAGE_EVERY,
      },
    });
  }
}
