/**
 * The Panels step on the index: what a screen and the api read of a design's panels. What
 * lays them out is on the kernel (`panels-kernel.ts`).
 */

export * from './empty-why';
export * from './energy-shown';
export * from './house-sun-facts';
export * from './house-sun-read';
export * from './panel-card';
export * from './panel-card-state';
export * from './panel-energy';
export { rowsHeldWrong } from './panel-held';
export { risesOver, TALL_FRAME_M, tallIn, walkedUnder } from './panel-holds';
export * from './panel-kept';
export * from './panel-layout';
export * from './panel-need';
export { panelsToCentimetre } from './panel-places';
export * from './panel-row-edit';
export * from './panel-row-model';
export * from './panel-rows';
export * from './panel-rows-cut';
export * from './panel-size';
export { rowsRaised, tablesAmong, withTables } from './panel-tables';
export * from './panels';
export * from './panels-add';
export * from './panels-cut';
export * from './panels-edit';
export * from './panels-foot';
export * from './panels-news';
export * from './panels-picker';
export * from './panels-safety';
export * from './panels-step';
export {
  type MonthsAsk,
  type PanelsYear,
  panelsYearOf,
  type YearAsk,
  yearMonthsOf,
} from './panels-year';
export { roofMaterialNow, roofShapeNow, roofSloped } from './roof-levels';
export * from './row-hand';
export { readyOfRow } from './steel-row-ready';
export * from './sun-ramp';
export type {
  DesignLosses,
  SetLoss,
  SheetFrom,
  YearLoss,
  YearLosses,
  YearLossName,
} from './year-loss';
export { SHEET_FROMS, sheetFromOf, YEAR_LOSSES } from './year-loss';
export * from './year-losses';
