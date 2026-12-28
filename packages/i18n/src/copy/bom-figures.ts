import { type FormatPack, formatNumber, formatWithUnit, type UiLanguage } from '@raylinea/domain';
import type { BomFigures } from './studio-bom-spec';
import { marketNamesOf } from './studio-wiring-figures';

/** A power, a voltage and a current on a datasheet are written to a tenth. */
const DIGITS = 1;
/** A side of a panel is written to the millimetre, a person's own count as typed. */
const COUNT_DIGITS = 3;

/** The figures the BOM's words place, in the market's own format and with its own names. */
export const bomFiguresOf = (pack: FormatPack, language: UiLanguage): BomFigures => ({
  number: (value) => formatNumber(pack, value, { maximumFractionDigits: COUNT_DIGITS }),
  of: (value, unit, digits = DIGITS) =>
    formatWithUnit(pack, value, unit, { maximumFractionDigits: digits }),
  names: marketNamesOf(pack, language),
});
