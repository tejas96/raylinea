import type { SupplyRules } from '../format/wiring-facts';
import type { InverterSheet } from './program-numbers';
import {
  type PvsystLine,
  pvsystBlock,
  pvsystCommercial,
  pvsystLines,
  pvsystMetres,
  pvsystText,
} from './program-pvsyst-lines';
import { supplyVolts } from './wiring-sources';

/** An inverter model as PVsyst's own file (`.OND`), from its datasheet. */

const W_PER_KW = 1000;
const PERCENT = 100;

/** The loads that the European efficiency is the mean of, as shares of the full one, and how much each counts. */
const EUROPEAN = [
  [0.05, 0.03],
  [0.1, 0.06],
  [0.2, 0.13],
  [0.3, 0.1],
  [0.5, 0.48],
  [1, 0.2],
] as const;
/** An inverter works best at about half its load. */
const BEST_AT = 0.5;
/** What the losses that grow with the load may be, beside the least loss: over this no inverter is built. */
const GROWS_MOST = 40;
const HALVINGS = 60;

/** What of the full power is lost at a share of it: what it always needs, a part that grows as the load and one as its square. */
interface Losses {
  readonly always: number;
  readonly asLoad: number;
  readonly asSquare: number;
}

const lostAt = ({ always, asLoad, asSquare }: Losses, load: number): number =>
  always + asLoad * load + asSquare * load * load;

/** The losses that give both efficiencies: the best at half load, and the European one. */
export function inverterLosses(bestPct: number, europeanPct: number): Losses {
  const least = PERCENT / bestPct - 1;
  const with_ = (asSquare: number): Losses => {
    const always = asSquare * BEST_AT * BEST_AT;
    return { always, asSquare, asLoad: least - 2 * asSquare * BEST_AT };
  };
  const meanOf = (losses: Losses): number =>
    EUROPEAN.reduce(
      (sum, [load, counts]) => sum + (counts * load) / (load + lostAt(losses, load)),
      0,
    );
  let [low, high] = [0, GROWS_MOST * least];
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (meanOf(with_(mid)) * PERCENT > europeanPct) low = mid;
    else high = mid;
  }
  return with_((low + high) / 2);
}

const LOADS = [0.05, 0.1, 0.2, 0.3, 0.5, 0.75, 1] as const;
const POINTS = 11;

/** Its power in and out, in watts: a point for each load, and the rest of the eleven empty. */
function curveLines(losses: Losses, fullW: number): readonly string[] {
  const points = [
    [losses.always * fullW, 0],
    ...LOADS.map((load) => [(load + lostAt(losses, load)) * fullW, load * fullW]),
  ];
  return pvsystBlock(
    'ProfilPIO=TCubicProfile',
    pvsystLines([
      ['NPtsMax', POINTS],
      ['NPtsEff', points.length],
      ['LastCompile', '$8085'],
      ['Mode', 1],
      ...Array.from({ length: POINTS }, (_, i): PvsystLine => {
        const [into = 0, out = 0] = points[i] ?? [];
        return [`Point_${i + 1}`, `${into.toFixed(1)},${out.toFixed(1)}`];
      }),
    ]),
    'End of TCubicProfile',
  );
}

/** What only one of the two sorts of inverter has. */
function sortOf({ spec }: InverterSheet) {
  if (spec.kind === 'micro_inverter') {
    return { inputs: spec.panels ?? 1, trackers: null, dcA: spec.maxDcA ?? null };
  }
  const { mppt, smallInputs } = spec;
  if (mppt == null) return { inputs: null, trackers: null, dcA: null };
  // The small ones are among them.
  const small = Math.min(smallInputs?.count ?? 0, mppt.count);
  return {
    inputs: (mppt.count - small) * mppt.stringsPerMppt + small * (smallInputs?.stringsPerMppt ?? 0),
    trackers: mppt.count,
    dcA: null,
  };
}

/** `supply`: what the grid has where the datasheet does not say it. */
export function programOnd(sheet: InverterSheet, supply: SupplyRules, from: string): string {
  const { brand, model, spec, numbers } = sheet;
  const { acKw, maxDcV, mpptMinV, mpptMaxV, efficiencyPct, europeanPct } = numbers;
  const { inputs, trackers, dcA } = sortOf(sheet);
  const losses = inverterLosses(efficiencyPct, europeanPct);
  // As the wiring takes them where the datasheet does not say.
  const phases = spec.phases ?? (spec.kind === 'inverter' ? 3 : 1);
  const size = spec.kind === 'inverter' ? spec : null;
  return pvsystText(
    pvsystBlock(
      'PVObject_=pvGInverter',
      [
        // Its list goes by this line, with a tab between the three.
        `Comment=${[brand, model, from].join('\t')}`,
        ...pvsystLines([
          ['Version', '6.81'],
          ['Flags', '$00381562'],
        ]),
        ...pvsystCommercial([
          ['Manufacturer', brand],
          ['Model', model],
          ['DataSource', from],
          ['Width', pvsystMetres(size?.widthMm)],
          ['Height', pvsystMetres(size?.heightMm)],
          ['Depth', pvsystMetres(size?.depthMm)],
          ['Weight', size?.weightKg?.toFixed(2) ?? null],
        ]),
        'Transfo=Without',
        ...pvsystBlock(
          'Converter=TConverter',
          [
            ...pvsystLines([
              ['PNomConv', acKw.toFixed(3)],
              ['PMaxOUT', acKw.toFixed(3)],
              ['VOutConv', (spec.acV ?? supplyVolts(phases, supply)).toFixed(1)],
              ['VMppMin', mpptMinV.toFixed(0)],
              ['VMPPMax', mpptMaxV.toFixed(0)],
              ['VAbsMax', maxDcV.toFixed(0)],
              ['PSeuil', (losses.always * acKw * W_PER_KW).toFixed(1)],
              ['EfficMax', efficiencyPct.toFixed(2)],
              ['EfficEuro', europeanPct.toFixed(2)],
              ['FResNorm', '0.00'],
              ['ModeOper', 'MPPT'],
              ['CompPMax', 'Lim'],
              ['CompVMax', 'Lim'],
              ['MonoTri', phases === 1 ? 'Mono' : 'Tri'],
              ['ModeAffEnum', 'Efficf_POut'],
              ['UnitAffEnum', 'kW'],
              ['PNomDC', (acKw * (1 + lostAt(losses, 1))).toFixed(3)],
              ['IMaxDC', dcA?.toFixed(1) ?? null],
              ['IMaxAC', spec.maxAcA?.toFixed(1) ?? null],
            ]),
            ...curveLines(losses, acKw * W_PER_KW),
          ],
          'End of TConverter',
        ),
        ...pvsystLines([
          ['NbInputs', inputs],
          ['NbMPPT', trackers],
        ]),
      ],
      'End of PVObject pvGInverter',
    ),
  );
}
