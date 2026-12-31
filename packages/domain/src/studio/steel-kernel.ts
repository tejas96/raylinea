/**
 * The Structure step's part of the studio kernel: the steel maker, its cut plan, the
 * weight on each foot, the checker, the parts list, the holes and the tape corners. The kernel's
 * entry hands it on whole; nothing on the index reaches it.
 */

export { objectSolidGround } from './objects-shade';
export { distanceToSegment } from './roof-shape';
export { buildDoesOf } from './steel-build-does';
export { buildJointsOf, fastenedAt, jointPartsOf } from './steel-build-joints';
export { buildOrderOf, buildPlaceOf, buildStepsOf, NO_STEP } from './steel-build-order';
export {
  type SteelCorner,
  type SteelCornerLeg,
  steelCornersOf,
} from './steel-corners';
export { bareRowsOf, legsMadeOf, rowsWithSteel, tablesByEngineer } from './steel-counted';
export {
  cutMmOf,
  cutPlanOf,
  type SteelCutPattern,
  type SteelCutPlan,
  type SteelStock,
  steelCutsOf,
  stockOf,
} from './steel-cuts';
export { steelEndsApart } from './steel-edit-apart';
export { endClampBoltsOf } from './steel-end-clamps';
export {
  type SteelCheckInput,
  type SteelFault,
  type SteelFaultKind,
  type SteelFootPart,
  type SteelWalkFault,
  steelFaultsOf,
} from './steel-faults';
export { type SteelFootLoad, type SteelTableLoad, steelFeetOf } from './steel-feet';
export { blockM3, castM3At } from './steel-feet-blocks';
export { type SteelHole, type SteelHoles, steelHolesOf } from './steel-holes';
export { steelKept } from './steel-kept';
export {
  type SteelTapGrid,
  type SteelTapLine,
  type SteelTapLines,
  steelTapLinesOf,
} from './steel-kernel-tap-lines';
export { type SteelTapped, steelTapped } from './steel-kernel-taps';
export { namesEnd } from './steel-leg-places';
export { blockOf, frontOf, legsOf, type MarkedLeg } from './steel-legs';
export {
  barKg,
  type SteelList,
  type SteelListSection,
  spotKg,
  steelListOf,
} from './steel-list';
export { type SteelFixingLine, type SteelFixings, steelFixingName } from './steel-list-fixings';
export {
  type PartsSaid,
  type SteelAnswered,
  steelFastenersOf,
  steelPartLinesOf,
} from './steel-list-lines';
export {
  holdsCountedOf,
  type SteelMadeOn,
  steelTablesSame,
  tableHoldsOf,
  tableKgOf,
  tablesKgOf,
} from './steel-list-table';
export * from './steel-maker';
export { type SteelOverEnd, steelLowestEndsOf, steelMadeOf } from './steel-maker-all';
export { type SteelAnswer, type SteelAsk, steelAnswerOf } from './steel-maker-answer';
export { steelAsksOf } from './steel-maker-asks';
export { floorAt } from './steel-maker-floor';
export type { TableMade } from './steel-maker-frame';
export { boltFor, walkUnderFreeOf } from './steel-maker-hand';
export {
  clashAt,
  makerSiteOf,
  type P2,
  type SteelBand,
  type SteelFall,
  type SteelKeepOff,
  type SteelMakerSite,
  type SteelRoofSite,
  type SteelRowAsk,
  type SteelSideAsk,
  type SteelSite,
} from './steel-maker-input';
export { CLEAT_M, JOIN_PLATE_M } from './steel-maker-joins';
export { rafterUpOf } from './steel-maker-leg-place';
export { BOLT_IN_LEG, BOLT_IN_RAFTER } from './steel-maker-legs';
export { KEEP_IN_M, SPAN_SLACK_M, stationsOf } from './steel-maker-lines';
export { steelPiecesOf } from './steel-maker-pieces';
export { panelLinesOf, purlinCountsOf, purlinPlacesOf } from './steel-maker-purlins';
export { placeOf } from './steel-maker-run';
export { sidesIn, steelSiteOf } from './steel-maker-site';
export { sectionOutlineOf } from './steel-outline';
export { type PieceMark, pieceMarksOf } from './steel-piece-marks';
export { splitRoomed } from './steel-split-room';
export { steelTablesOf } from './steel-tables';
