import type { MemberRef, MonthlyBill } from '@raylinea/contracts';
import { type Coordinate, minorUnits } from '@raylinea/domain';
import { minorUnitsToDecimal } from '@raylinea/domain/server';

/** The tenant's currency as a read states an amount: the code and its minor unit. */
export interface TenantMoney {
  readonly currencyCode: string;
  readonly minorUnitDigits: number;
}

/** The tenant market's currency, as the pack's formats state it. */
export function moneyOf(formats: { currency: string; minorUnitDigits: number }): TenantMoney {
  return { currencyCode: formats.currency, minorUnitDigits: formats.minorUnitDigits };
}

/** The bill typed from a call is `assumed`; the document carries the currency. */
export function monthlyBillOf(minor: number | null, money: TenantMoney): MonthlyBill | null {
  if (minor === null) return null;
  return { amount: minorUnitsToDecimal(minorUnits(minor), money.minorUnitDigits), tier: 'assumed' };
}

/** A member reference, or `null` where no member is named. */
export function memberRefOf(userId: string | null, name: string | null): MemberRef | null {
  return userId === null ? null : { userId, name: name ?? '' };
}

/** A site's pin as its two columns hold it: both halves, or no pin (`lead_site_pin_whole`). */
export function sitePinOf(latitude: number | null, longitude: number | null): Coordinate | null {
  return latitude === null || longitude === null ? null : { latitude, longitude };
}
