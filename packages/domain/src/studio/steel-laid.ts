import { MM_PER_M } from '../format/measurement';
import { savedPoint } from './ground';
import { savedTurnDeg } from './panel-places';
import { filledCells } from './panel-rows';
import type { PanelFacts, PanelRow } from './panels';
import { STEEL_LAID_LENGTH } from './steel-values';

/**
 * A row's `laid` (`T-M05-005`): a short sum of its panels and where they stand, kept on its steel
 * row, so the Structure step knows which rows changed while it was away. It is 12 lowercase letters
 * and digits, as every reader since the steel was first saved takes it, and its head says how it was
 * made:
 *
 * - `v3` and 10 more: the sum of method 3, written when the steel was in step with the panels;
 * - `h3`, 5 and 5: the steel followed a change on a page that asks before it takes anything a hand
 *   made (`steelMarkedHere`): the 5 after the head of the sum it was in step with, then the 5 after
 *   the head of the sum the change left;
 * - `new` and 9 zeros (`STEEL_LAID_NEW`): steel given outside the step, to a row no sum names yet;
 * - anything else: made by another method, taken again quietly. An older method's sum has no designed
 *   head; one that happens to start `v3` or `h3` is named once.
 */

declare const STEEL_LAID: unique symbol;
/** A row's sum: made only by `laidOf` and `STEEL_LAID_NEW`, and read back through `isSteelLaid`. */
export type SteelLaid = string & { readonly [STEEL_LAID]: true };

declare const LAID_NOW: unique symbol;
/** The sum of a row's panels as they stand now, worked out by `laidOf`: never a stored one. */
export type SteelLaidNow = SteelLaid & { readonly [LAID_NOW]: true };

/** A sum's shape: the contract's pattern (the spec's) and the brand's one test. */
export const STEEL_LAID_PATTERN = new RegExp(`^[0-9a-z]{${STEEL_LAID_LENGTH}}$`);
/** A stored sum, as a reader takes it. */
export const isSteelLaid = (text: string): text is SteelLaid => STEEL_LAID_PATTERN.test(text);

/**
 * The method's mark: a change to what the sum reads changes it. A sum with another head reads as
 * `other` and is taken again quietly; one with this head that the panels no longer give is named once.
 * A later method change keeps the retired method for one release, and names a row whose stored sum
 * differs from the retired method's sum of today's panels.
 */
const METHOD = '3';
const SUM = `v${METHOD}`;
const HERE = `h${METHOD}`;
const HEAD = SUM.length;
const HALF = 5;

/**
 * The sum of a row given steel by a change made outside the Structure step: no row's panels give it, so
 * the step names that row once as new, then writes its true sum.
 */
export const STEEL_LAID_NEW = 'new'.padEnd(STEEL_LAID_LENGTH, '0') as SteelLaid;

/** FNV-1a, 64 bits, as two 32-bit halves: offset basis and prime (2^40 + 0x1b3). */
const FNV_HIGH = 0xcbf29ce4;
const FNV_LOW = 0x84222325;
const FNV_PRIME_LOW = 0x1b3;
const FNV_PRIME_SHIFT = 2 ** 8;
const WORD = 2 ** 32;
const BASE = 36;

/** The UTF-8 bytes of a text. */
function utf8Of(text: string): number[] {
  const bytes: number[] = [];
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code < 0x80) bytes.push(code);
    else if (code < 0x800) bytes.push(0xc0 | (code >> 6), 0x80 | (code & 0x3f));
    else if (code < 0x10000)
      bytes.push(0xe0 | (code >> 12), 0x80 | ((code >> 6) & 0x3f), 0x80 | (code & 0x3f));
    else
      bytes.push(
        0xf0 | (code >> 18),
        0x80 | ((code >> 12) & 0x3f),
        0x80 | ((code >> 6) & 0x3f),
        0x80 | (code & 0x3f),
      );
  }
  return bytes;
}

/** A 64-bit FNV-1a hash of a text's UTF-8 bytes, in base 36. */
function fnv1a64(text: string): string {
  let high = FNV_HIGH;
  let low = FNV_LOW;
  for (const byte of utf8Of(text)) {
    low = (low ^ byte) >>> 0;
    // Times the prime: the low half by 0x1b3, carried up, and the low half shifted 40 bits up.
    const lowTimes = low * FNV_PRIME_LOW;
    const carry = Math.floor(lowTimes / WORD);
    high = (high * FNV_PRIME_LOW + carry + ((low * FNV_PRIME_SHIFT) >>> 0)) >>> 0;
    low = lowTimes >>> 0;
  }
  let digits = '';
  while (high > 0 || low > 0) {
    const rest = high % BASE;
    high = Math.floor(high / BASE);
    const part = rest * WORD + low;
    low = Math.floor(part / BASE);
    digits = (part % BASE).toString(BASE) + digits;
  }
  return digits;
}

const HALF_DEGREES = 2;
const CM = 100;
const TURN = 360;

/** A direction as the save keeps it, as one of 0 to under 360: 360 and 0 are one direction. */
const turnOf = (degrees: number) => ((savedTurnDeg(degrees) % TURN) + TURN) % TURN;

/**
 * A row's sum now: the text `<across>x<up>|<way>|<form>|<hold>|<tilt to 0.5°>|<low edge in
 * cm>|<gap in mm>|<long side>x<short side in mm>|<filled cells>|<middle east>x<north in
 * cm>|<direction in hundredths of a degree, 0 to under 360>`, hashed with 64-bit FNV-1a over UTF-8, in
 * base 36, its last 10 characters after `v3`. The place is read as the save keeps it, so a row reads
 * the same sum before and after its save. A saved sum is compared with it on every device, so what it
 * reads changes only with its method's mark.
 */
export function laidOf(
  row: Pick<
    PanelRow,
    'across' | 'up' | 'way' | 'form' | 'hold' | 'tilt' | 'low' | 'gap' | 'out' | 'at' | 'turnDeg'
  >,
  panel: Pick<PanelFacts, 'lengthMm' | 'widthMm'> | undefined,
): SteelLaidNow {
  const length = panel?.lengthMm ?? null;
  const width = panel?.widthMm ?? null;
  const [long, short] =
    length !== null && width !== null
      ? [Math.max(length, width), Math.min(length, width)]
      : [length, width];
  const mm = (side: number | null) => (side === null ? '' : String(Math.round(side)));
  const at = savedPoint(row.at);
  const text = [
    `${row.across}x${row.up}`,
    row.way,
    row.form,
    row.hold,
    String(Math.round(row.tilt.degrees * HALF_DEGREES) / HALF_DEGREES),
    String(Math.round(row.low.metres * CM)),
    String(Math.round(row.gap.metres * MM_PER_M)),
    `${mm(long)}x${mm(short)}`,
    filledCells(row).join(','),
    `${Math.round(at.east * CM)}x${Math.round(at.north * CM)}`,
    String(Math.round(turnOf(row.turnDeg) * CM)),
  ].join('|');
  const size = STEEL_LAID_LENGTH - HEAD;
  return `${SUM}${fnv1a64(text).padStart(size, '0').slice(-size)}` as SteelLaidNow;
}

/** The first half of a sum of this method, as a followed sum keeps it. */
const halfOf = (sum: SteelLaid) => sum.slice(HEAD, HEAD + HALF);

/**
 * How a row's stored sum reads against `now`, its panels' sum:
 * - `same`: in step;
 * - `new`: steel given outside the step, to a row no sum names;
 * - `here`: changed on a page that asks before it takes anything a hand made, and as it left it;
 * - `away`: changed where nothing was asked of a hand's steel — for a row a hand changed, an older
 *   page; a row with no hand's change reads so wherever it changed — what a hand placed may be gone;
 * - `other`: made by another method: taken again quietly, never named.
 */
export type LaidRead = 'same' | 'new' | 'here' | 'away' | 'other';

/** Whether a stored sum was made by another method: read without working out the sum now. */
export const laidByOther = (stored: SteelLaid): boolean =>
  stored !== STEEL_LAID_NEW && !stored.startsWith(SUM) && !stored.startsWith(HERE);

export function laidRead(stored: SteelLaid, now: SteelLaidNow): LaidRead {
  if (stored === now) return 'same';
  if (stored === STEEL_LAID_NEW) return 'new';
  if (laidByOther(stored)) return 'other';
  if (stored.startsWith(SUM)) return 'away';
  const half = halfOf(now);
  if (stored.slice(HEAD, HEAD + HALF) === half) return 'same';
  return stored.slice(HEAD + HALF) === half ? 'here' : 'away';
}

/** Whether a stored sum says the steel is in step with the panels that give `now`. */
export const laidInStep = (stored: SteelLaid, now: SteelLaidNow): boolean =>
  laidRead(stored, now) === 'same';

/**
 * The sum a row keeps after a change on this page took its panels from `was` to `now` (`was`: its
 * sum before the change, which it was in step with or followed here). `null`: the sum stands — it
 * was out of step another way before, or the change left it as it was. `was` is `null` for
 * a row that takes its first hand's change with this one: it had none to lose before.
 */
export function laidFollowed(
  stored: SteelLaid,
  was: SteelLaidNow | null,
  now: SteelLaidNow,
): SteelLaid | null {
  const before = laidRead(stored, was ?? now);
  if (before === 'new' || before === 'other' || (before === 'away' && was !== null)) return null;
  // In step again: the plain sum, as if nothing had changed.
  if (laidRead(stored, now) === 'same') return stored === now ? null : now;
  const first = halfOf(stored);
  const next = `${HERE}${first}${halfOf(now)}` as SteelLaid;
  return next === stored ? null : next;
}
