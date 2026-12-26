import type { MarketFormat } from '@raylinea/ui';

/** A panel by its brand and its watts — "Waaree 585 W" — and by its brand alone while nobody knows them. */
export const panelName = (format: MarketFormat, brand: string, watt: number | null): string =>
  watt === null ? brand : `${brand} ${format.withUnit(watt, 'W')}`;
