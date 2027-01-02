import type { BomRead } from '@raylinea/contracts';
import { onPaperOf, type ShownBom } from '@raylinea/domain';
import type { Translator } from '../runtime';
import { officeLineOf } from './bom-paper-rows';
import { studioBomWords } from './studio-bom';
import type { BomFigures } from './studio-bom-spec';
import { studioSteelWords } from './studio-steel';

/** What a BOM buys, in words: the lines of the office's paper with no amount and no label, for a product that reads it. */
export function bomBoughtOf(
  t: Translator['t'],
  say: BomFigures,
  { groups }: Pick<ShownBom, 'groups'>,
): BomRead {
  const words = studioBomWords(t, studioSteelWords(t));
  return groups.flatMap(({ group, lines: all }) => {
    const lines = all
      .filter((line) => onPaperOf('office', line))
      .map((line) => {
        const { order, ...stands } = officeLineOf(line, words, say);
        return { ...stands, quantity: order };
      });
    return lines.length === 0 ? [] : [{ group, name: words.group(group), lines }];
  });
}
