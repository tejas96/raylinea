import { Inject, Injectable } from '@nestjs/common';
import {
  billingCheckout,
  type Db,
  type DbTransaction,
  subscription,
  subscriptionInvoice,
  subscriptionPayment,
  tenant,
} from '@raylinea/db';
import {
  type BillingState,
  type ChargeFailed,
  type ChargeStanding,
  type ChargeSucceeded,
  type MarketPack,
  type MinorUnits,
  type SuccessEffect,
} from '@raylinea/domain';
import { ADMIN_DB } from '@raylinea/server/db/admin.token';
import { and, eq } from 'drizzle-orm';
import { clearOpenNotices } from './billing-notice.admin.repository';
import {
  applySuccess,
  closeCheckout,
  moveOnFailure,
  planPaidFor,
} from './charge-moves.admin.repository';
import { type LockedSubscription, lockSubscription } from './charge-standing.admin.repository';
import {
  type CollectedOn,
  type Conversion,
  collectedOn,
  type Renewal,
} from './collected-on.admin.repository';
import { type LimitsFor, recomputeEntitlements } from './entitlement.admin.repository';
import { issueInvoice, payRenewalInvoice } from './invoice.admin.repository';
import { addOnsCollectedBy } from './overage-invoicing.admin.repository';
import { startReactivated } from './reactivation.admin.repository';

/** What one charge came to; a recorded payment names the total its invoice issued for. */
export type SuccessRecorded =
  | { readonly kind: 'recorded' | 'dead'; readonly invoiced: MinorUnits }
  | { readonly kind: 'duplicate' }
  | { readonly kind: 'unknown subscription' }
  | { readonly kind: 'another currency'; readonly companyCurrency: string };

/**
 * Charge truth's one transaction. A gateway's messages cross every company, so this rides
 * the admin pool. The subscription row is read `FOR UPDATE` first: a charge, a failure and the
 * timers' conditional move each find it where the one before left it. What a charge does is
 * domain's; the caller hands it in as `decide`.
 *
 * The invoice with the overage add-ons the debit collected, the entitlement recompute and the dunning clear
 * ride `recordSuccess`'s transaction: every recorded payment issues its invoice, a dead one's too.
 */
@Injectable()
export class ChargeAdminRepository {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(ADMIN_DB) private readonly db: Db) {}

  /** The subscription a gateway ref collects for (`collected-on.admin.repository.ts`). */
  collectedOn(gatewayRef: string): Promise<CollectedOn | null> {
    return collectedOn(this.db, gatewayRef);
  }

  /** The mandate a subscription was collected on; `null` for a payment link, a trial or none. */
  async mandateOf(subscriptionId: string): Promise<string | null> {
    const [row] = await this.db
      .select({ gatewayRef: billingCheckout.gatewayRef })
      .from(subscription)
      .innerJoin(billingCheckout, eq(billingCheckout.gatewayRef, subscription.gatewayRef))
      .where(and(eq(subscription.id, subscriptionId), eq(billingCheckout.collection, 'mandate')))
      .limit(1);
    return row?.gatewayRef ?? null;
  }

  /** The market whose book a subscription's limits come from; `null` for no such subscription. */
  async marketOf(subscriptionId: string): Promise<string | null> {
    const [row] = await this.db
      .select({ marketCode: tenant.marketCode })
      .from(subscription)
      .innerJoin(tenant, eq(tenant.id, subscription.tenantId))
      .where(eq(subscription.id, subscriptionId))
      .limit(1);
    return row?.marketCode ?? null;
  }

  async recordSuccess(
    charge: ChargeSucceeded,
    recordedAt: number,
    decide: (standing: ChargeStanding) => SuccessEffect,
    limitsFor: LimitsFor,
    pack: MarketPack,
    conversion: Conversion | null = null,
    renewal: Renewal | null = null,
  ): Promise<SuccessRecorded> {
    return this.db.transaction(async (tx) => {
      const held = await lockSubscription(tx, charge.subscriptionId);
      if (held === null) return { kind: 'unknown subscription' };
      if (held.currencyCode !== charge.currencyCode) {
        return { kind: 'another currency', companyCurrency: held.currencyCode };
      }
      const effect = decide(held);
      if (effect.outcome === 'reactivate') {
        return startReactivated(tx, held, charge, {
          recordedAt,
          conversion,
          effect,
          pack,
          limitsFor,
        });
      }
      const [paid] = await tx
        .insert(subscriptionPayment)
        .values({
          tenantId: held.tenantId,
          subscriptionId: held.id,
          gatewayChargeRef: charge.chargeRef,
          amountMinor: charge.amount,
          currencyCode: charge.currencyCode,
          paysThrough: new Date(charge.paysThrough),
          occurredAt: new Date(charge.occurredAt),
          recordedAt: new Date(recordedAt),
        })
        .onConflictDoNothing({ target: subscriptionPayment.gatewayChargeRef })
        .returning({ id: subscriptionPayment.id });
      if (!paid) return { kind: 'duplicate' };
      const issue = () =>
        invoicePayment(tx, held, charge, {
          paymentId: paid.id,
          recordedAt,
          pack,
          conversion,
          renewal,
        });
      // The page was paid, whatever the charge does to the row: it can take no second payment.
      if (conversion !== null) await closeCheckout(tx, conversion.checkoutId, recordedAt);
      if (effect.outcome !== 'live') return { kind: 'dead', invoiced: await issue() };
      const plan = await planPaidFor(tx, held.tenantId, conversion, renewal);
      await applySuccess(tx, held, effect, {
        occurredAt: charge.occurredAt,
        recordedAt,
        conversion,
        renewal,
        plan,
        pack,
      });
      // Only a charge that moves the row ends its unpaid spell; a late one leaves the ladder running.
      if (effect.moveTo !== null) await clearOpenNotices(tx, held.tenantId, paid.id, recordedAt);
      await recomputeEntitlements(tx, {
        tenantId: held.tenantId,
        subscriptionId: held.id,
        base: limitsFor(conversion?.tier ?? held.tier),
        now: recordedAt,
      });
      return { kind: 'recorded', invoiced: await issue() };
    });
  }

  /**
   * A renewal still unpaid at its due moment is the failed charge: its invoice turns
   * `failed`, and the row moves as a failure moves it, at that moment, in one transaction. The
   * row's lock comes first, so a payment landing at the same moment either paid the invoice
   * already — nothing changes — or waits and then pays the `failed` one. `null`: no longer
   * `issued`.
   */
  async recordRenewalUnpaid(
    renewal: { invoiceId: string; subscriptionId: string; dueAt: number },
    decide: (standing: ChargeStanding) => BillingState | null,
  ): Promise<boolean | null> {
    return this.db.transaction(async (tx) => {
      const held = await lockSubscription(tx, renewal.subscriptionId);
      if (held === null) return null;
      const [failed] = await tx
        .update(subscriptionInvoice)
        .set({ status: 'failed' })
        .where(
          and(
            eq(subscriptionInvoice.id, renewal.invoiceId),
            eq(subscriptionInvoice.status, 'issued'),
          ),
        )
        .returning({ id: subscriptionInvoice.id });
      if (failed === undefined) return null;
      return moveOnFailure(tx, held, decide, renewal.dueAt);
    });
  }

  /** `null` when the subscription does not exist; else whether the failure moved it. */
  async recordFailure(
    failure: ChargeFailed,
    decide: (standing: ChargeStanding) => BillingState | null,
  ): Promise<boolean | null> {
    return this.db.transaction(async (tx) => {
      const held = await lockSubscription(tx, failure.subscriptionId);
      if (held === null) return null;
      return moveOnFailure(tx, held, decide, failure.occurredAt);
    });
  }
}

/**
 * The payment's invoice. The invoice takes its market's series row: taken last, so every other
 * charge in the market waits on it for as short a time as the transaction allows. A renewal link's
 * payment pays the invoice raised with it; its add-ons are already on it.
 */
async function invoicePayment(
  tx: DbTransaction,
  held: LockedSubscription,
  charge: ChargeSucceeded,
  on: {
    readonly paymentId: string;
    readonly recordedAt: number;
    readonly pack: MarketPack;
    readonly conversion: Conversion | null;
    readonly renewal: Renewal | null;
  },
): Promise<MinorUnits> {
  const { conversion, renewal } = on;
  const paidRenewal =
    renewal === null ? null : await payRenewalInvoice(tx, renewal.invoiceId, on.paymentId);
  if (paidRenewal !== null) return paidRenewal;
  const collectedOn = conversion?.gatewayRef ?? held.gatewayRef;
  const addOns =
    collectedOn === null || renewal !== null
      ? []
      : await addOnsCollectedBy(tx, {
          tenantId: held.tenantId,
          subscriptionId: held.id,
          gatewayRef: collectedOn,
          occurredAt: charge.occurredAt,
        });
  return issueInvoice(
    tx,
    {
      tenantId: held.tenantId,
      subscriptionId: held.id,
      planPriceId: conversion?.planPriceId ?? held.planPriceId,
      paysThrough: charge.paysThrough,
      issuedAt: on.recordedAt,
      pack: on.pack,
      addOns,
    },
    { kind: 'payment', paymentId: on.paymentId },
  );
}
