import { randomUUID } from 'node:crypto';
import type { BillingGateway, GatewayEvent } from '@raylinea/contracts';
import { type Db, entitlement, planPrice, subscription } from '@raylinea/db';
import {
  type BillingCycle,
  IN_PACK,
  listedPrice,
  type MinorUnits,
  MS_PER_DAY,
  type Tier,
  TRIAL_DAYS,
} from '@raylinea/domain';
import { platformSaleTotal } from '@raylinea/domain/server';
import { and, eq } from 'drizzle-orm';
import { PinoLogger } from 'nestjs-pino';
import { ChargeAdminRepository } from '../../src/modules/billing/charge.admin.repository';
import { ChargeService } from '../../src/modules/billing/charge.service';
import { EntitlementAdminRepository } from '../../src/modules/billing/entitlement.admin.repository';
import { EntitlementRepository } from '../../src/modules/billing/entitlement.repository';
import { EntitlementService } from '../../src/modules/billing/entitlement.service';
import { EntitlementOverrideAdminRepository } from '../../src/modules/billing/entitlement-override.admin.repository';
import {
  type AlertFacts,
  type BillingAlert,
  BillingAlerts,
} from '../../src/modules/billing/internal/billing-alerts';
import {
  DEVELOPMENT_SIGNATURE_HEADER,
  DevelopmentBillingGateway,
  developmentSignature,
} from '../../src/modules/billing/internal/billing-gateway.development';
import { PlanChangePaidAdminRepository } from '../../src/modules/billing/plan-change.paid.admin.repository';
import { UsageAdminRepository } from '../../src/modules/billing/usage.admin.repository';
import { UsageRepository } from '../../src/modules/billing/usage.repository';
import { UsageService } from '../../src/modules/billing/usage.service';
import type { openPools } from '../support/fixture';
import { marketsOf } from '../support/market';

type Pools = ReturnType<typeof openPools>;

/** A logger that writes nothing, for the services a suite composes by hand. */
export const silentLogger = (): PinoLogger => new PinoLogger({ pinoHttp: { level: 'silent' } });

/** The development gateway, as the billing module binds it under test. */
export const aDevelopmentGateway = (): DevelopmentBillingGateway =>
  new DevelopmentBillingGateway(silentLogger());

/** A company's trial, ending at `trialEndsAt`. */
export async function aTrial(db: Db, tenantId: string, trialEndsAt: number): Promise<string> {
  const startedAt = new Date(trialEndsAt - TRIAL_DAYS * MS_PER_DAY);
  const [row] = await db
    .insert(subscription)
    .values({
      tenantId,
      state: 'trialing',
      stateEnteredAt: startedAt,
      trialEndsAt: new Date(trialEndsAt),
      createdAt: startedAt,
    })
    .returning({ id: subscription.id });
  if (row === undefined) throw new Error('the trial was not written');
  return row.id;
}

/** A gateway message as the development gateway signs it: the bytes, and its headers. */
export function signed(event: GatewayEvent): {
  body: GatewayEvent;
  headers: Record<string, string>;
} {
  return {
    body: event,
    headers: { [DEVELOPMENT_SIGNATURE_HEADER]: developmentSignature(JSON.stringify(event)) },
  };
}

/** The real alerts, which also keep what they raised for a suite to read. */
export class RecordedAlerts extends BillingAlerts {
  readonly raised: [BillingAlert, AlertFacts][] = [];

  override raise(alert: BillingAlert, facts: AlertFacts): void {
    this.raised.push([alert, facts]);
    super.raise(alert, facts);
  }
}

/**
 * The plan columns of a converted subscription, on a price row of its own. The row sits in a market
 * no pack publishes, so no suite ever reads it as the current price; the IN book gives its amounts.
 */
export async function aPlan(
  db: Db,
  tier: Tier = 'growth',
  cycle: BillingCycle = 'monthly',
): Promise<{ tier: Tier; cycle: BillingCycle; planPriceId: string; gatewayRef: string }> {
  const [row] = await db
    .insert(planPrice)
    .values({
      marketCode: 'ZZ',
      packVersion: `test-${randomUUID()}`,
      tier,
      cycle,
      currencyCode: 'INR',
      listMinor: listedOf(tier, cycle),
      collectedMinor: collectedFor(tier, cycle),
      gatewayPlanRef: `plan_${randomUUID()}`,
      createdAt: new Date(),
    })
    .returning({ id: planPrice.id });
  if (row === undefined) throw new Error('the plan price was not written');
  return { tier, cycle, planPriceId: row.id, gatewayRef: `sub_${randomUUID()}` };
}

function listedOf(tier: Tier, cycle: BillingCycle): MinorUnits {
  const list = listedPrice(IN_PACK.priceBook, tier, cycle);
  if (list === null) throw new Error(`the IN book sells no ${tier} ${cycle}`);
  return list;
}

/** What the IN gateway collects for a tier on a cycle — from the book and the pack, never typed. */
export function collectedFor(tier: Tier, cycle: BillingCycle): MinorUnits {
  return platformSaleTotal(IN_PACK, listedOf(tier, cycle));
}

/**
 * Entitlements as `billing.module.ts` composes them, over the real repositories on both pools. The
 * book is read from the published pack, so a suite publishes it first (`publishIndiaPack`).
 */
export function entitlementServiceOf(pools: Pools): EntitlementService {
  return new EntitlementService(
    new EntitlementRepository(pools.tenants),
    new EntitlementAdminRepository(pools.admin.db),
    new EntitlementOverrideAdminRepository(pools.admin.db),
    marketsOf(pools),
    silentLogger(),
  );
}

/** The usage ledger as `billing.module.ts` composes it, over the real repositories on both pools. */
export function usageServiceOf(pools: Pools): UsageService {
  return new UsageService(
    new UsageRepository(pools.tenants),
    new UsageAdminRepository(pools.admin.db),
    entitlementServiceOf(pools),
  );
}

/** The charge path as `billing.module.ts` composes it, over the real admin repository. */
export function chargeServiceOf(
  pools: Pools,
  alerts: BillingAlerts = new BillingAlerts(silentLogger()),
  gateway: BillingGateway = aDevelopmentGateway(),
): ChargeService {
  return new ChargeService(
    new ChargeAdminRepository(pools.admin.db),
    alerts,
    entitlementServiceOf(pools),
    marketsOf(pools),
    gateway,
    new PlanChangePaidAdminRepository(pools.admin.db),
    silentLogger(),
  );
}

/**
 * A voice allowance of `minutes` a month on the company's stored limits, as a support credit would
 * leave it: Starter bundles none, and the reckoning reads the stored limits.
 */
export async function aVoiceAllowance(pools: Pools, tenantId: string, minutes: number) {
  await pools.admin.db
    .update(entitlement)
    .set({ limitKind: 'count', limitValue: minutes })
    .where(
      and(eq(entitlement.tenantId, tenantId), eq(entitlement.entitlementKey, 'voice_minutes')),
    );
}

/** Billable voice minutes of the company, ledgered in seconds at `at`. */
export async function voiceMinutes(pools: Pools, tenantId: string, minutes: number, at: number) {
  await usageServiceOf(pools).record(
    {
      tenantId,
      meter: 'voice_minutes',
      quantity: minutes * SECONDS_PER_MINUTE,
      billable: true,
      subjectKind: 'tenant',
      subjectRef: tenantId,
      idempotencyKey: randomUUID(),
      occurredAt: new Date(at).toISOString(),
    },
    at,
  );
}

const SECONDS_PER_MINUTE = 60;
