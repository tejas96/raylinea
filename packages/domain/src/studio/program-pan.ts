import type { PanelFacts } from './panels';
import { type Diode, diodeOf } from './program-diode';
import type { PanelSheet } from './program-numbers';
import {
  pvsystBlock,
  pvsystCommercial,
  pvsystLines,
  pvsystMetres,
  pvsystText,
} from './program-pvsyst-lines';

/** A panel model as PVsyst's own file (`.PAN`), from its datasheet. */

const MILLI = 1000;
const PERCENT = 100;

export const isThinFilm = ({ technology }: Pick<PanelFacts, 'technology'>): boolean =>
  technology === 'thin_film';

/** What a panel's cells are, by PVsyst's names. A datasheet says thin film, and not of which kind. */
const CELLS: Readonly<Record<string, string>> = {
  mono: 'mtSiMono',
  mono_perc: 'mtSiMono',
  topcon: 'mtSiMono',
  poly: 'mtSiPoly',
  hjt: 'mtHIT',
  thin_film: 'mtCdTe',
};
/** `undefined`: the datasheet does not say of what its cells are. */
export const cellsNamed = ({ technology }: Pick<PanelFacts, 'technology'>): string | undefined =>
  CELLS[technology ?? ''];
/** What nearly every panel is of. */
const CELLS_ELSE = 'mtSiMono';

const share = (percent: number, of: number): number => (percent / PERCENT) * of;

export interface PanMade {
  readonly text: string;
  /** `false`: the numbers of the datasheet are of no panel that is possible, so PVsyst has to give its own. */
  readonly hasDiode: boolean;
}

const diodeLines = (diode: Diode) =>
  pvsystLines([
    ['RShunt', diode.shunt.toFixed(0)],
    ['Rp_0', diode.darkShunt.toFixed(0)],
    ['Rp_Exp', diode.shuntExp.toFixed(2)],
    ['RSerie', diode.series.toFixed(4)],
    ['Gamma', diode.gamma.toFixed(4)],
    ['muGamma', diode.gammaPerK.toFixed(5)],
  ]);

export function programPan({ brand, model, spec, numbers }: PanelSheet, from: string): PanMade {
  const { vocV, vmpV, iscA, impA, watt, cells } = numbers;
  const iscPerK = share(numbers.tempCoeffIscPct, iscA);
  const vocPerK = share(numbers.tempCoeffVocPct, vocV);
  const diode = diodeOf({
    ...{ vocV, vmpV, iscA, impA, cells, iscPerK },
    ...{ pmaxPctPerK: numbers.tempCoeffPmaxPct, isThinFilm: isThinFilm(spec) },
  });
  const both = spec.bifacialityPct ?? 0;
  const text = pvsystText(
    pvsystBlock(
      'PVObject_=pvModule',
      [
        ...pvsystLines([
          ['Version', '7.2'],
          ['Flags', '$00900243'],
        ]),
        ...pvsystCommercial([
          ['Manufacturer', brand],
          ['Model', model],
          ['DataSource', from],
          ['Width', pvsystMetres(numbers.widthMm)],
          ['Height', pvsystMetres(numbers.lengthMm)],
          ['Depth', pvsystMetres(spec.frameMm)],
          ['Weight', spec.weightKg?.toFixed(2) ?? null],
        ]),
        ...pvsystLines([
          ['Technol', cellsNamed(spec) ?? CELLS_ELSE],
          ['NCelS', cells],
          ['NCelP', 1],
          ['GRef', 1000],
          ['TRef', '25.0'],
          ['PNom', watt.toFixed(1)],
          ['BifacialityFactor', both > 0 ? share(both, 1).toFixed(3) : null],
          ['Isc', iscA.toFixed(3)],
          ['Voc', vocV.toFixed(2)],
          ['Imp', impA.toFixed(3)],
          ['Vmp', vmpV.toFixed(2)],
          ['muISC', (iscPerK * MILLI).toFixed(2)],
          ['muVocSpec', (vocPerK * MILLI).toFixed(1)],
          ['muPmpReq', numbers.tempCoeffPmaxPct.toFixed(3)],
        ]),
        ...(diode === null ? [] : diodeLines(diode)),
        ...pvsystLines([['VMaxIEC', spec.maxSystemV ?? null]]),
      ],
      'End of PVObject pvModule',
    ),
  );
  return { text, hasDiode: diode !== null };
}
