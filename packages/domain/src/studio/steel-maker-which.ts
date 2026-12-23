import type { SteelFrame } from './steel';
import { MAKER_FRAMES, readyIn, type SteelRowAsk } from './steel-maker-input';

/** Which maker makes a table: a frame on legs, a low frame of weights, one on the roof itself, a pergola. */
export type TableMaker = 'frame' | 'low' | 'roof' | 'pergola';

/** The maker of a table, by its frame where that decides, else by how its row is held; `null`: none yet. */
export function tableMakerOf(
  hold: SteelRowAsk['hold'],
  ready: SteelFrame['ready'],
): TableMaker | null {
  if (hold === 'walk_under' && ready === 'pergola') return 'pergola';
  // A cable frame holds a low frame on a cover as well as a row lying on a sloped roof; rail-less and
  // in-roof say so themselves where a row does not lie on a roof they take.
  if (readyIn(MAKER_FRAMES, ready)) return 'roof';
  switch (hold) {
    case 'blocks':
    case 'bolted':
    case 'walk_under':
      return 'frame';
    case 'weights':
      return 'low';
    case 'flat_on':
      return 'roof';
    default:
      return null;
  }
}
