import type { SteelMarketFacts } from '../format/steel-facts';
import type { BasisFact } from './design-basis';
import type { DrawingBasis } from './drawing-basis-ask';
import { basisRow, rowsFrom } from './drawing-basis-rows';
import { numbersIn } from './drawing-layout-lists';
import { materialsOf } from './drawing-loads-facts';
import type { DrawingWords } from './drawing-words';
import type { EngineerListFrame } from './steel-engineer';

/** The structure in the design basis report: its frames by their sources, and what they are made of. */

export function steelRows(
  ask: DrawingBasis,
  frames: readonly EngineerListFrame[],
  { bandsSource }: Pick<SteelMarketFacts, 'bandsSource'>,
  words: DrawingWords,
): readonly BasisFact[] {
  const { basis, cover, layout } = words;
  const { document, steel, concrete, tables, legs } = ask;
  const { design, panelSheet, engineer } = basis.from;
  if (steel === null) return [basisRow(basis.names.steel, cover.notMade, null, true)];
  const { metals, sections, zinc, block, bolts, panel } = materialsOf(
    { document, steel, concrete },
    words,
  );
  return [
    basisRow(cover.facts.tables, layout.legs(numbersIn(tables), legs), design),
    ...frames.map((frame) => {
      const { says, from } = basis.frame(frame, bandsSource);
      const isStart = frame.rule === null && !frame.byHand;
      return basisRow(basis.names.frame, says, from, isStart || frame.under.length > 0);
    }),
    ...rowsFrom([...metals, ...sections, ...zinc, ...block, ...bolts], design, words),
    ...rowsFrom(panel, panelSheet, words),
    basisRow(basis.names.strength, basis.notChecked, engineer, true),
  ];
}
