import { cableNamed, type WiringFault } from '@raylinea/domain';
import type { Translator } from '../runtime';
import type { WiringFigures } from './studio-wiring-figures';

type T = Translator['t'];

/** What is wrong with a cable (`T-M05-006`). */
export const CABLE = {
  thin: /*i18n*/ { id: 'The cable of string {string} is too thin' },
  thinGrid: /*i18n*/ { id: 'The cable to the meter is too thin' },
  thinBattery: /*i18n*/ { id: 'The cable of the battery is too thin' },
  thinCombiner: /*i18n*/ { id: 'The cable of a combiner box is too thin' },
  thinWhy: /*i18n*/ { id: 'It cannot carry the current' },
  loses: /*i18n*/ { id: 'The cable of string {string} loses {percent}' },
  /** Of all of them from the inverter to where solar joins, one after another. */
  losesGrid: /*i18n*/ { id: 'The AC cables lose {percent}' },
  losesBattery: /*i18n*/ { id: 'The cable of the battery loses {percent}' },
  losesCombiner: /*i18n*/ { id: 'The cable of a combiner box loses {percent}' },
  losesCombiners: /*i18n*/ { id: 'The cables of {count, number} combiner boxes lose too much' },
  losesWhy: /*i18n*/ { id: 'A thicker cable loses less' },
  thickest: /*i18n*/ { id: 'No cable is thicker. Move the inverter nearer' },
  thickestBattery: /*i18n*/ { id: 'No cable is thicker. Move the battery nearer' },
  noWay: /*i18n*/ { id: 'The cable of string {string} finds no way' },
  noWayWhy: /*i18n*/ { id: 'Move the inverter, or bend the cable' },
  noWayGrid: /*i18n*/ { id: 'The cable to the meter finds no way' },
  noWayGridWhy: /*i18n*/ { id: 'Move the inverter, or the meter' },
} as const;

/** What is wrong with a cable, by what it serves. */
export function cableSaid(
  t: T,
  fault: WiringFault & { readonly kind: 'thin_cable' | 'loses' },
  say: WiringFigures,
) {
  const { string } = fault;
  // No string's: the battery's, a combiner's, or one on the way to the meter.
  const of = cableNamed(fault.cable)?.of;
  const [thin, loses, thickest] =
    of === 'battery'
      ? [CABLE.thinBattery, CABLE.losesBattery, CABLE.thickestBattery]
      : of === 'combiner'
        ? [CABLE.thinCombiner, CABLE.losesCombiner, CABLE.thickest]
        : [CABLE.thinGrid, CABLE.losesGrid, CABLE.thickest];
  if (fault.kind === 'thin_cable') {
    return {
      title: string === null ? t(thin) : t(CABLE.thin, { string }),
      line: t(CABLE.thinWhy),
    };
  }
  const percent = say.percent(fault.lossPercent);
  const title = string === null ? t(loses, { percent }) : t(CABLE.loses, { string, percent });
  return { title, line: t(fault.thickest ? thickest : CABLE.losesWhy) };
}
