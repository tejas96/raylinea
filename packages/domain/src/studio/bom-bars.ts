import type { SteelCoat, SteelSection } from '../format/steel-facts';
import type { BomSpec } from './bom';
import { type Counted, sizedPart } from './bom-lines';
import type { StudioDocument } from './document';
import { BAR_PART, type SteelAnswered } from './steel-list-lines';
import type { SteelPartName } from './steel-parts';
import { steelSectionName } from './steel-section-name';

/** The bars of a BOM: what the cut plans of the steel buy, each section and length once. */

/** The whole bars of one section and one length, of every frame that uses it. */
interface Bars {
  readonly name: string;
  readonly section: SteelSection;
  readonly coat: SteelCoat | null;
  readonly barM: number;
  readonly uses: Set<SteelPartName>;
  bars: number;
  kg: number;
}

/** The coat of the steel, where every frame that stands has the same. */
export function coatOf(
  { rows }: SteelAnswered['made'],
  frames: NonNullable<StudioDocument['steel']>['frames'],
): SteelCoat | null {
  const standing = new Set(rows.map(({ frame }) => frame));
  const coats = new Set(frames.flatMap(({ id, coat }) => (standing.has(id) ? [coat] : [])));
  const [only] = coats;
  return coats.size === 1 && only !== undefined ? only : null;
}

/** The bars to buy, each with its kilos and what is cut from it; and the pieces no bar is long enough for. */
export function barsBought(
  { made, list, cuts }: SteelAnswered,
  coat: SteelCoat | null,
): readonly Counted[] {
  const all = new Map<string, Bars>();
  for (const { size, stock, bars, buyM } of cuts) {
    const section = made.sizes[size];
    if (section === undefined || bars === 0) continue;
    const name = steelSectionName(section);
    const own = section.mat === 'steel' ? coat : null;
    const key = `${name}|${section.grade}|${stock.barM}`;
    const had = all.get(key) ?? {
      ...{ name, section, coat: own, barM: stock.barM },
      ...{ uses: new Set<SteelPartName>(), bars: 0, kg: 0 },
    };
    had.bars += bars;
    had.kg += buyM * section.kgM;
    for (const piece of list.pieces) {
      const part = piece.size === size ? BAR_PART[piece.kind] : null;
      if (part !== null) had.uses.add(part);
    }
    all.set(key, had);
  }
  const whole = [...all.values()].map(
    ({ name, section, coat: own, barM, uses, bars, kg }): Counted => {
      const spec: BomSpec = { kind: 'bar', section, uses: [...uses], coat: own, barM, kg };
      return {
        group: 'mms',
        part: 'bar',
        name: sizedPart('bar', name),
        spec,
        amount: bars,
        unit: 'bars',
      };
    },
  );
  const long = list.over.flatMap(({ size, mm, n }): Counted[] => {
    const section = made.sizes[size];
    if (section === undefined) return [];
    const name = sizedPart('bar_long', `${steelSectionName(section)}, ${mm} mm`);
    return [{ group: 'mms', part: 'bar_long', name, amount: n, rank: mm }];
  });
  return [...whole, ...long];
}
