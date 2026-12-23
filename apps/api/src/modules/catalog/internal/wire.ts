import type {
  CatalogImportRowWire,
  RateEntryWire,
  ResolvedCatalogItemWire,
} from '@raylinea/contracts';
import {
  basisPointsToPercent,
  catalogSpecSchema,
  effectiveImportCells,
  type ImportCurrency,
  minorUnitsOfDecimal,
  type ResolvedCatalogItem,
} from '@raylinea/domain';
import { minorUnitsToDecimal, readImportPrice } from '@raylinea/domain/server';
import type { PreviewRow, StoredRow } from '../catalog.import-rows.repository';
import type { ItemRate, RecordedRate } from '../catalog.rates.repository';

/** Whether this reader sees money, and how many digits the tenant's currency carries. */
export interface MoneyView {
  readonly visible: boolean;
  readonly minorUnitDigits: number;
}

/**
 * A resolved item on the wire. For a reader without `onboarding.manage_catalog` in any form the
 * money keys are LEFT OUT, never nulled (ruling 1A, b12): `null` already means "nothing in force".
 */
export function resolvedWire(item: ResolvedCatalogItem, money: MoneyView): ResolvedCatalogItemWire {
  const { tax, rate, certifications, badges, ...rest } = item;
  const shown = { ...rest, certifications: [...certifications], badges: [...badges] };
  if (!money.visible) return shown;
  return {
    ...shown,
    tax: tax === null ? null : { source: tax.source, pct: basisPointsToPercent(tax.value) },
    rate:
      rate === null
        ? null
        : {
            source: rate.source,
            amount: minorUnitsToDecimal(rate.value.amount, money.minorUnitDigits),
            currencyCode: rate.value.currency,
            effectiveOn: rate.value.effectiveOn,
          },
  };
}

/** A ledger row as the history shows it: the stored decimal scaled to the currency's digits. */
export function rateEntryWire(entry: RecordedRate, minorUnitDigits: number): RateEntryWire {
  return {
    amount: entry.amount === null ? null : scaledAmount(entry.amount, minorUnitDigits),
    currencyCode: entry.currency,
    effectiveOn: entry.effectiveOn,
    recordedAt: entry.recordedAt.toISOString(),
  };
}

/** A rate in force as a reader is shown it; null when the ledger's last entry cleared it. */
export function storedRateWire(
  rate: ItemRate,
  minorUnitDigits: number,
): CatalogImportRowWire['catalogPrice'] {
  if (rate.amount === null) return null;
  return {
    source: rate.on,
    amount: scaledAmount(rate.amount, minorUnitDigits),
    currencyCode: rate.currency,
    effectiveOn: rate.effectiveOn,
  };
}

/** The column's decimal text scaled to the currency's digits, as every wire amount is. */
function scaledAmount(stored: string, minorUnitDigits: number): string {
  return minorUnitsToDecimal(minorUnitsOfDecimal(stored, minorUnitDigits), minorUnitDigits);
}

/**
 * The report's two prices for one row: a row the run wrote shows the rate in force
 * before its write and the rate it wrote; any other row of a run, the rate its item holds now and
 * none applied — it is unchanged. A row not yet run shows neither.
 */
export function reportPricesWire(
  row: PreviewRow,
  minorUnitDigits: number,
): Pick<CatalogImportRowWire, 'priceBefore' | 'priceApplied'> {
  const priced = (rate: ItemRate | null) =>
    rate === null ? null : storedRateWire(rate, minorUnitDigits);
  if (row.written !== null) {
    return { priceBefore: priced(row.written.before), priceApplied: priced(row.written.applied) };
  }
  return { priceBefore: row.result === null ? null : priced(row.rate), priceApplied: null };
}

/** A cell's price as the file or the typed fix gives it, or null where it reads none. */
function filePriceOf(row: Pick<StoredRow, 'cells' | 'fix'>, currency: ImportCurrency) {
  const price = readImportPrice(effectiveImportCells(row).rate, currency);
  return price.ok ? price.amount : null;
}

export function rowWire(row: PreviewRow, currency: ImportCurrency): CatalogImportRowWire {
  const match =
    row.catalogItemId !== null
      ? { source: 'platform_item' as const, id: row.catalogItemId }
      : row.tenantCatalogItemId !== null
        ? { source: 'own_item' as const, id: row.tenantCatalogItemId }
        : null;
  return {
    rowNumber: row.rowNumber,
    cells: { ...row.cells },
    fix: { ...row.fix },
    leftOut: row.leftOut,
    answer: row.answer,
    outcome: row.outcome,
    attention: row.attention.map((item) => ({ reason: item.reason, fields: [...item.fields] })),
    match,
    named: row.named.map((item) => {
      const spec = catalogSpecSchema.parse(item.spec);
      return {
        source: item.source,
        id: item.id,
        brand: item.brand,
        model: item.model,
        kind: spec.kind,
        spec,
      };
    }),
    repeats:
      row.repeats === null
        ? null
        : { rowNumber: row.repeats.rowNumber, filePrice: filePriceOf(row.repeats, currency) },
    filePrice: filePriceOf(row, currency),
    catalogPrice: row.rate === null ? null : storedRateWire(row.rate, currency.minorUnitDigits),
    result: row.result,
    failure: row.failure,
    ...reportPricesWire(row, currency.minorUnitDigits),
  };
}
