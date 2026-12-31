import type { BoltFinish, SteelBoltStart } from '../format/steel-facts';
import type { SteelSection } from './steel-frame';

/**
 * A steel section's name, and a bolt's, as the trade writes them and every screen shows them:
 * a section's shape mark, then its sizes in mm, the thickness last —
 * `C 70 × 40 × 15 × 2.0`, `L 40 × 40 × 4`. Never translated, so one owner writes them.
 */

const MARK: Readonly<Record<string, string>> = {
  c: 'C',
  u: 'U',
  z: 'Z',
  hat: 'Ω',
  angle: 'L',
  strut: 'Strut',
  square: 'SHS',
  box: 'RHS',
  pipe: 'CHS',
  rail: 'Rail',
};
/** Sizes stand a space either side of ×, as the steel tables write them. */
const BY = ' × ';
/** A thin wall is written to a tenth of a mm (2.0); a whole thick one as it is (4). */
const THICK_WHOLE_MM = 3;

const thickness = (t: number): string =>
  Number.isInteger(t) && t >= THICK_WHOLE_MM ? String(t) : t.toFixed(1);

/** A bolt's finish as the trade marks it: stainless A2, or hot-dip zinc grade 8.8. */
const FINISH: Readonly<Record<BoltFinish, string>> = { ss304: 'SS 304', hdg88: 'HDG 8.8' };

/** A bolt's grade alone, as the trade marks it. */
export const steelFinishName = (finish: BoltFinish): string => FINISH[finish];

/** A bolt as it is bought: `M12 × 30, SS 304`; without its finish, `M12 × 30`. */
export function steelBoltName(
  bolt: Readonly<Record<'d' | 'long', number>> & { readonly finish?: BoltFinish },
): string {
  const size = `M${bolt.d}${BY}${bolt.long}`;
  return bolt.finish === undefined ? size : `${size}, ${FINISH[bolt.finish]}`;
}

/** A bolt with no length: one torque turns them all. */
export const steelBoltKind = ({ d, finish }: Pick<SteelBoltStart, 'd' | 'finish'>): string =>
  `M${d} ${FINISH[finish]}`;

/** A section's shape mark alone ("RHS", "C"); a shape no table names yet by its own code. */
export const steelSectionMark = (shape: string): string => MARK[shape] ?? shape.toUpperCase();

type Named = Pick<SteelSection, 'shape' | 'h' | 'b' | 't' | 'lip'>;

/** A section's sizes alone: `48 × 36 × 2.0`. */
function sizesOf(size: Named): string {
  const t = thickness(size.t);
  if (size.shape === 'pipe') return `Ø${size.h}${BY}${t}`;
  const sides = size.lip === undefined ? [size.h, size.b] : [size.h, size.b, size.lip];
  return [...sides, t].join(BY);
}

/** The name of a section; a shape no table names yet is written by its own code. */
export const steelSectionName = (size: Named): string =>
  `${steelSectionMark(size.shape)} ${sizesOf(size)}`;

/** A section's name beside its part's own: a rail's sizes alone, as its part's name says rail already. */
export const steelSectionBeside = (size: Named): string =>
  size.shape === 'rail' ? sizesOf(size) : steelSectionName(size);
