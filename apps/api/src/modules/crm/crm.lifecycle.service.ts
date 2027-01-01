import { HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  type DisqualifyLead,
  LEAD_TRANSITION_REFUSED,
  type LeadAct,
  type LeadDetail,
  leadLifecycleContract,
  type MarkLost,
  type SnoozeLead,
} from '@raylinea/contracts';
import {
  disqualify,
  junk,
  markLost,
  markQualified,
  reopen,
  snooze,
  wakeNow,
} from '@raylinea/domain';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { refusalWithFacts } from '@raylinea/server/errors/contract-exception';
import { moneyOf } from '@raylinea/server/wire-parts';
import { SettingsService } from '@raylinea/studio-server/settings';
import {
  blockWrongNumber,
  CrmLifecycleRepository,
  closeLost,
  type LeadActPlan,
  nextStepAfterReopen,
  wakeDayMoved,
} from './crm.lifecycle.repository';

/**
 * The lead's life after capture: each act is domain's
 * decision on the locked lead, and a move the machine does not allow from where the lead stands is
 * refused with domain's reason — stage and state stay two fields throughout.
 */
@Injectable()
export class CrmLifecycleService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(CrmLifecycleRepository) private readonly lifecycle: CrmLifecycleRepository,
    @Inject(SettingsService) private readonly settings: SettingsService,
  ) {}

  /** *Mark qualified*: the six answers inform, a person decides. */
  markQualified(reader: Reader, leadId: string, body: LeadAct, act: Act) {
    return this.run(reader, leadId, body, act, { decide: (lead) => markQualified(lead) });
  }

  /** Snooze to a date after today; the lead wakes at 09:00 tenant time that day. */
  snooze(reader: Reader, leadId: string, body: SnoozeLead, act: Act) {
    return this.run(reader, leadId, body, act, {
      decide: (lead, context) => snooze(lead, body.wakeOn, context.today),
      follows: wakeDayMoved(body.wakeOn),
    });
  }

  /** *Wake up now*: back to its stage at once, with no task raised for the waker. */
  wake(reader: Reader, leadId: string, body: LeadAct, act: Act) {
    return this.run(reader, leadId, body, act, { decide: (lead) => wakeNow(lead) });
  }

  /** Disqualify with one of the six; a wrong number blocks every dial. */
  disqualify(reader: Reader, leadId: string, body: DisqualifyLead, act: Act) {
    return this.run(reader, leadId, body, act, {
      decide: (lead, context) => disqualify(lead, body.reason, context),
      ...(body.reason === 'wrong_number' && { follows: blockWrongNumber }),
    });
  }

  /**
   * Mark lost with one of the seven reasons: the lead's open tasks are
   * cancelled, so a reopen months later brings back none of them, and the loss is audited.
   */
  lost(reader: Reader, leadId: string, body: MarkLost, act: Act) {
    return this.run(reader, leadId, body, act, {
      decide: (lead, context) =>
        markLost(lead, { reason: body.reason, resurfaceOn: body.resurfaceOn ?? null }, context),
      follows: closeLost,
    });
  }

  /** Junk: out of every queue, found by search alone, never deleted. */
  junk(reader: Reader, leadId: string, body: LeadAct, act: Act) {
    return this.run(reader, leadId, body, act, { decide: (lead, context) => junk(lead, context) });
  }

  /** Reopen: back at its stage, the close kept, the reopen counted. */
  reopen(reader: Reader, leadId: string, body: LeadAct, act: Act) {
    return this.run(reader, leadId, body, act, {
      decide: (lead) => reopen(lead),
      follows: nextStepAfterReopen,
    });
  }

  private async run(
    reader: Reader,
    leadId: string,
    body: LeadAct,
    act: Act,
    plan: LeadActPlan,
  ): Promise<LeadDetail> {
    const money = moneyOf((await this.settings.packOf(reader.tenantId)).formats);
    const capturedAt = new Date(body.capturedAt);
    const outcome = await this.lifecycle.act(reader, leadId, plan, capturedAt, money, act);
    if (outcome.outcome === 'not-found') throw new NotFoundException('No such lead.');
    if (outcome.outcome === 'refused') {
      throw refusalWithFacts(
        leadLifecycleContract.snooze.responses[422],
        HttpStatus.UNPROCESSABLE_ENTITY,
        {
          code: LEAD_TRANSITION_REFUSED,
          message: 'The lead cannot make that move from where it stands.',
          facts: { refusal: outcome.refusal },
        },
      );
    }
    return outcome.detail;
  }
}
