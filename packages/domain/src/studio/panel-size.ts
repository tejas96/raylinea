/**
 * A design's size in panels and in kWp, each read from the other. A size is shown to one
 * decimal, and a typed one is compared as it is shown: typing back the size on the screen keeps every
 * panel, where a plain division would drop one in about a third of sizes.
 */

const WATTS_PER_KW = 1_000;
const TENTHS = 10;
/** A sum of watts may miss its own decimal by this much. */
const SLACK = 1e-9;

/** The size of some panels of one model, in kW. */
export const kwOfPanels = (panels: number, watt: number): number => (panels * watt) / WATTS_PER_KW;

/** A size as the screen shows it: to one decimal. */
export const kwpShown = (kw: number): number => Math.round(kw * TENTHS + SLACK) / TENTHS;

/**
 * The most panels whose size, as it is shown, is not over the one typed. `standingKw`: what stays
 * beside them, rows a person keeps or panels of another model.
 */
export function panelsOfKwp(typedKwp: number, watt: number, standingKw = 0): number {
  if (watt <= 0) return 0;
  const fits = (panels: number) =>
    kwpShown(standingKw + kwOfPanels(panels, watt)) <= typedKwp + SLACK;
  let panels = Math.max(0, Math.floor(((typedKwp - standingKw) * WATTS_PER_KW) / watt));
  while (fits(panels + 1)) panels += 1;
  while (panels > 0 && !fits(panels)) panels -= 1;
  return panels;
}

/** The most panels not over a limit of the power company or of the incentive: the true size, never the shown one. */
export const panelsWithin = (limitKw: number, watt: number): number =>
  watt <= 0 ? 0 : Math.floor((limitKw * WATTS_PER_KW) / watt + SLACK);

/** The first number of panels that reaches a size. */
export const panelsReaching = (sizeKw: number, watt: number): number =>
  watt <= 0 ? 0 : Math.ceil((sizeKw * WATTS_PER_KW) / watt - SLACK);

/** From each size up, a year's energy is shown to the nearest this many: an estimate, never to the unit. */
const ENERGY_STEPS = [
  { from: 100_000, step: 1_000 },
  { from: 1_000, step: 100 },
  { from: 100, step: 10 },
] as const;

const stepOf = (kwh: number) => ENERGY_STEPS.find(({ from }) => kwh >= from)?.step ?? 1;
const FINER = 10;

/** A year's energy as the screen shows it, in kWh. */
export function kwhShown(kwh: number): number {
  const step = stepOf(kwh);
  return Math.round(kwh / step) * step;
}

/** The step that the months and the losses of such a year are shown in: ten times finer than the year itself. */
export const kwhPartStep = (kwh: number): number => Math.max(1, stepOf(kwh) / FINER);
