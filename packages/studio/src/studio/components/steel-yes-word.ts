import type { SteelYes } from '@raylinea/data/react';
import type { StudioCanvasWords } from '@raylinea/i18n';
import { roofsWord } from './StudioSteelLines';

/** The yes's words: one frame's own, both, the other roof's, or turning the panels first. */
export function yesWord(yes: SteelYes | null, words: StudioCanvasWords) {
  const said = words.steel.roofs;
  if (yes === null) return words.steel.use;
  if (yes.kind === 'all') return said.yesAll(yes.lines);
  if (yes.kind === 'for') return said.yesFor(roofsWord(yes, words));
  if (yes.kind === 'turn') return said.turn;
  return said.yesWith(yes.ready) ?? words.steel.use;
}
