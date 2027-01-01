import { HttpStatus } from '@nestjs/common';
import {
  DESIGN_ACT_REFUSED,
  type DesignDetail,
  type DesignSubjectWire,
  type DesignWire,
  designActRefusedEnvelope,
} from '@raylinea/contracts';
import {
  type DesignActRefusal,
  homeTariffOf,
  incentiveCapKw,
  isSubsidyAvailable,
  type MarketPack,
  minorUnits,
  type RoofType,
  requiredSubsidySchemes,
  type SiteRoofHint,
} from '@raylinea/domain';
import { minorUnitsToDecimal, unitsOfBill, unitsOfHomeBill } from '@raylinea/domain/server';
import {
  type ContractException,
  refusalWithFacts,
} from '@raylinea/server/errors/contract-exception';
import { memberRefOf, moneyOf, monthlyBillOf } from '@raylinea/server/wire-parts';
import type { DesignFacts, DesignRow } from '../studio.repository';
import { toHundredth } from './hundredth';

/** One design as the wire carries it. */
export function designWireOf(row: DesignRow): DesignWire {
  return {
    id: row.id,
    ordinal: row.ordinal,
    mount: row.mount,
    status: row.status,
    recommended: row.recommended,
    createdBy: memberRefOf(row.createdBy, row.createdByName),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * The deal's roof type in the studio's words. The studio names no record of this host's: a roof
 * type it has no roof for (panels on the ground) is no hint.
 */
const SITE_ROOF: Record<RoofType, SiteRoofHint | null> = {
  rcc_flat: 'concrete_flat',
  metal_shed: 'metal_shed',
  tile: 'tile',
  ground_array: null,
};

type SiteNeed = Pick<
  DesignSubjectWire,
  | 'monthlyUnitsKwh'
  | 'tariffPerKwh'
  | 'monthlyBill'
  | 'currencyCode'
  | 'isHome'
  | 'marksFirst'
  | 'incentiveCapKw'
>;

/**
 * The customer's bill, and the units it pays for: a home's by its power company's own
 * steps where the market holds them, any other at the market's usual tariff, which then goes with it.
 */
function billOf(facts: DesignFacts, { formats }: MarketPack): SiteNeed {
  const money = moneyOf(formats);
  const bill = monthlyBillOf(facts.monthlyBillMinor, money);
  if (bill === null || facts.monthlyBillMinor === null) return {};
  const paid = { monthlyBill: bill.amount, currencyCode: money.currencyCode };
  const steps =
    facts.segment === 'residential'
      ? homeTariffOf(formats.utilities.homeTariffs, facts.site.utilityOperator)
      : null;
  if (steps !== null) {
    const phase = facts.site.supplyPhase === 'three' ? 'three' : 'single';
    const units = unitsOfHomeBill(minorUnits(facts.monthlyBillMinor), steps, phase);
    return { ...paid, monthlyUnitsKwh: toHundredth(units) };
  }
  const tariff = formats.proposal?.typicalTariffPerKwh ?? null;
  const units = tariff === null ? null : unitsOfBill(minorUnits(facts.monthlyBillMinor), tariff);
  if (tariff === null || units === null) return paid;
  return {
    ...paid,
    monthlyUnitsKwh: toHundredth(units),
    tariffPerKwh: minorUnitsToDecimal(tariff, money.minorUnitDigits),
  };
}

/** What the incentive asks of a panel, and where it stops growing, for a customer it reaches. */
function incentiveOf({ segment }: DesignFacts, { subsidy }: MarketPack): SiteNeed {
  if (segment === null || !isSubsidyAvailable(subsidy, segment)) return {};
  const capKw = incentiveCapKw(subsidy);
  return {
    marksFirst: [...requiredSubsidySchemes(subsidy)],
    ...(capKw === null || capKw <= 0 ? {} : { incentiveCapKw: capKw }),
  };
}

/** What the host was told of the site, left out where it was told nothing. */
function toldOf({ consumerNumber, applicationNumber, movedPin }: DesignFacts) {
  return {
    ...(consumerNumber !== null && { consumerNumber }),
    ...(applicationNumber !== null && { applicationNumber }),
    ...(movedPin !== null && { movedPin }),
  };
}

/** A design opened: the studio's two blocks, the host's subject, and the reader's right to change it. */
export function designDetailOf(
  facts: DesignFacts,
  pack: MarketPack,
  canEdit: boolean,
): DesignDetail {
  return {
    design: designWireOf(facts.design),
    site: facts.site,
    subject: {
      leadId: facts.dealId,
      customerName: facts.customerName,
      customerPhone: facts.mayOpenDeal ? facts.customerPhone : null,
      mayOpenLead: facts.mayOpenDeal,
      siteRoof: facts.roofType === null ? null : SITE_ROOF[facts.roofType],
      ...(facts.mayOpenDeal ? billOf(facts, pack) : {}),
      ...(facts.segment === null ? {} : { isHome: facts.segment === 'residential' }),
      ...incentiveOf(facts, pack),
      ...toldOf(facts),
    },
    canEdit,
  };
}

/** A refusal the design's deal gave, as the route declares it. */
export function refusedAct(refusal: DesignActRefusal): ContractException {
  return refusalWithFacts(designActRefusedEnvelope, HttpStatus.UNPROCESSABLE_ENTITY, {
    code: DESIGN_ACT_REFUSED,
    message: 'The design cannot do that from where its lead stands.',
    facts: { refusal },
  });
}
