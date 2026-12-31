/**
 * The one-diode model of a panel, which PVsyst counts every hour with. A datasheet does not have its numbers, so they are
 * solved as PVsyst's own defaults are: the curve goes through the three points of the datasheet, at 200 W/m² the panel is 3 %
 * less efficient, and its power falls with the heat as the datasheet says.
 */

export interface DiodeAsk {
  readonly vocV: number;
  readonly vmpV: number;
  readonly iscA: number;
  readonly impA: number;
  /** In series. */
  readonly cells: number;
  /** Of the short-circuit amps, in A for each degree. */
  readonly iscPerK: number;
  readonly pmaxPctPerK: number;
  readonly isThinFilm: boolean;
}

export interface Diode {
  /** In ohms: at full sun, in the dark, and how fast the one becomes the other. */
  readonly shunt: number;
  readonly darkShunt: number;
  readonly shuntExp: number;
  readonly series: number;
  readonly gamma: number;
  readonly gammaPerK: number;
}

/** Of one electron, in eV for each kelvin. */
const BOLTZMANN = 8.617333262e-5;
const AT_K = 298.15;
const FULL_SUN = 1000;
const LOW_SUN = 200;
const LOW_SUN_LOSS = -0.03;
const HOTTER_K = 20;
/** What an electron needs to leave its place, in eV. */
const GAP_EV = { silicon: 1.121, thin_film: 1.5 };
const DARK_TIMES = { silicon: 4, thin_film: 12 };
const SHUNT_EXP = 5.5;
/** Of the amps that are lost between a short circuit and full power, the part that the shunt has. */
const SHUNT_SHARE = 0.2;
const GAMMA = { min: 0.3, max: 3 };
const GAMMA_PER_K = 0.02;
const HALVINGS = 80;

/** Where `miss` is nothing between two ends; `null`: it is on one side at both. */
function crossing(miss: (at: number) => number, from: number, to: number): number | null {
  let [low, high] = [from, to];
  const start = Math.sign(miss(low));
  if (!(start * Math.sign(miss(high)) <= 0)) return null;
  for (let i = 0; i < HALVINGS; i++) {
    const mid = (low + high) / 2;
    if (Math.sign(miss(mid)) === start) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

interface Curve {
  readonly light: number;
  readonly dark: number;
  /** Gamma, the cells and the heat as one number, in volts. */
  readonly volts: number;
  readonly series: number;
  readonly shunt: number;
}

/** What a panel gives at a voltage behind its series resistance. */
const ampsAt = ({ light, dark, volts, shunt }: Curve, behind: number): number =>
  light - dark * Math.expm1(behind / volts) - behind / shunt;

const GOLDEN = (Math.sqrt(5) - 1) / 2;

/** The most watts of a curve, whose volts are never more than `mostV`. */
function mostWatts(curve: Curve, mostV: number): number {
  const watts = (behind: number) => {
    const amps = ampsAt(curve, behind);
    return amps * (behind - amps * curve.series);
  };
  let [low, high] = [0, mostV];
  for (let i = 0; i < HALVINGS; i++) {
    const [a, b] = [high - (high - low) * GOLDEN, low + (high - low) * GOLDEN];
    if (watts(a) < watts(b)) low = a;
    else high = b;
  }
  return watts((low + high) / 2);
}

interface Solved {
  readonly gamma: number;
  readonly curve: Curve;
}

/** The curve through the three points, with a series resistance; `null`: no such panel is possible. */
function throughPoints(ask: DiodeAsk, shunt: number, series: number): Solved | null {
  const { vocV, vmpV, iscA, impA, cells } = ask;
  const curveOf = (gamma: number): Curve => {
    const volts = gamma * cells * BOLTZMANN * AT_K;
    const open = Math.expm1(vocV / volts);
    const short = Math.expm1((iscA * series) / volts);
    const dark = (iscA + (iscA * series - vocV) / shunt) / (open - short);
    return { volts, series, shunt, dark, light: dark * open + vocV / shunt };
  };
  const gamma = crossing(
    (at) => ampsAt(curveOf(at), vmpV + impA * series) - impA,
    GAMMA.min,
    GAMMA.max,
  );
  return gamma === null ? null : { gamma, curve: curveOf(gamma) };
}

/** `null`: the datasheet's numbers are of no panel that is possible. */
export function diodeOf(ask: DiodeAsk): Diode | null {
  const { vocV, vmpV, iscA, impA, cells, iscPerK, pmaxPctPerK } = ask;
  if (vmpV >= vocV || impA >= iscA) return null;
  const sort = ask.isThinFilm ? 'thin_film' : 'silicon';
  const shunt = vmpV / (SHUNT_SHARE * (iscA - impA));
  const darkShunt = DARK_TIMES[sort] * shunt;
  const fallen = Math.exp(-SHUNT_EXP);
  const rest = (shunt - darkShunt * fallen) / (1 - fallen);
  const lowShunt = rest + (darkShunt - rest) * Math.exp((-SHUNT_EXP * LOW_SUN) / FULL_SUN);
  const lowSunLoss = ({ curve }: Solved): number => {
    const share = LOW_SUN / FULL_SUN;
    const low = { ...curve, light: curve.light * share, shunt: lowShunt };
    return mostWatts(low, vocV) / share / mostWatts(curve, vocV) - 1;
  };
  // Over this no gamma is left that takes the curve through the points.
  const most = (vocV - vmpV) / impA;
  const solved = (series: number) => throughPoints(ask, shunt, series);
  const miss = (at: number) => {
    const at200 = solved(at);
    return at200 === null ? 1 : lowSunLoss(at200) - LOW_SUN_LOSS;
  };
  const series = crossing(miss, 0, most);
  const cold = series === null ? null : solved(series);
  if (series === null || cold === null) return null;
  const hotK = AT_K + HOTTER_K;
  const wattsHot = (gammaPerK: number): number => {
    const gamma = cold.gamma + gammaPerK * HOTTER_K;
    const grown =
      (hotK / AT_K) ** 3 * Math.exp((GAP_EV[sort] / (BOLTZMANN * gamma)) * (1 / AT_K - 1 / hotK));
    const curve = {
      ...cold.curve,
      light: cold.curve.light + iscPerK * HOTTER_K,
      dark: cold.curve.dark * grown,
      volts: gamma * cells * BOLTZMANN * hotK,
    };
    return mostWatts(curve, vocV);
  };
  const wanted = 1 + (pmaxPctPerK / 100) * HOTTER_K;
  const coldWatts = mostWatts(cold.curve, vocV);
  const gammaPerK = crossing((at) => wattsHot(at) / coldWatts - wanted, -GAMMA_PER_K, GAMMA_PER_K);
  if (gammaPerK === null) return null;
  return { shunt, darkShunt, shuntExp: SHUNT_EXP, series, gamma: cold.gamma, gammaPerK };
}
