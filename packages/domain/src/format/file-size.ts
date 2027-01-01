import { formatWithUnit } from './measurement';
import type { FormatPack } from './pack';

/** As a computer counts, so a limit of 20 MB reads as the 20 MB it is set to. */
const STEP = 1024;
const UNITS = ['KB', 'MB', 'GB'] as const;

/** A file's size in the market's digits: `640 KB`, `2.4 MB`, `18 MB`. One that holds anything is 1 KB. */
export function formatFileSize(pack: FormatPack, bytes: number): string {
  const kilobytes = bytes / STEP;
  const at = kilobytes < STEP ? 0 : kilobytes < STEP ** 2 ? 1 : 2;
  const size = kilobytes / STEP ** at;
  return formatWithUnit(pack, at === 0 ? Math.ceil(size) : size, UNITS[at], {
    maximumFractionDigits: size < 10 ? 1 : 0,
  });
}
