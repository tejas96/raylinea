/**
 * The Panels step's part of the studio kernel: where panels may stand, the fill, the way
 * to each panel, the sun of each, and the checker. The kernel's entry hands it on whole.
 */

export { type HouseSunAsk, houseSunOf } from './house-sun';
export { wayOf } from './panel-cross-ways';
export { emptySiteBlockers } from './panel-empty-site';
export { type FaultInput, gapBox, panelFaultsOf, rowsCheckOf } from './panel-faults';
export {
  holdOn,
  holdsFor,
  houseTurnOf,
  lowOf,
  onLowFrame,
  roofMaterialLike,
  roofOnSlab,
} from './panel-holds';
export { PANEL_THICK_M, rowModelOf } from './panel-model';
export { levelsAbove, type RoofAsk } from './panel-offers-ask';
export type { OfferInput, OfferWork } from './panel-offers-work';
export { worthsOf } from './panel-pick';
export { farFromLine, insideRings, meetsShape } from './panel-quads';
export {
  type PanelRoom,
  panelRoomsOf,
  type RoofRooms,
  roofMountingOf,
} from './panel-room';
export {
  type BlockReason,
  type RoomBlock,
  type RoomInput,
  standsUnderRow,
  thingRing,
} from './panel-room-blocks';
export { floorUpAt, type RowSurface, rowSurfaceOf } from './panel-stand';
export {
  leastShareOf,
  type PanelSun,
  type RowStanding,
  type RowSun,
  rowSunsOf,
  sunWithRows,
  underSun,
} from './panel-sun';
export { shadesHeater } from './panel-sun-side';
export { thingBox } from './panel-thing-box';
export { panelWayOf } from './panel-way';
export {
  openStretchesOn,
  type RoofStretch,
  skyEdgesOn,
  type WayUp,
  walledStretchesOn,
  waysOnto,
} from './panel-way-edges';
export { panelWaysOf } from './panel-ways';
export { winterGapOf } from './panel-winter-gap';
export {
  type DrawnForShade,
  type PanelCheck,
  type PanelDesign,
  type PlacedRowSun,
  panelLayoutOf,
  panelsCheckedOf,
  panelWorkOf,
  placedSunsOf,
} from './panel-work';
export {
  type RowHeld,
  rowEndFits,
  rowPulling,
  rowRaisedAt,
  rowSlid,
  rowToggled,
  rowTurning,
} from './panel-work-acts';
export { type AddAsk, rowAddedNear } from './panel-work-add';
export {
  type RowDistance,
  rowAtDistance,
  rowDistancesOf,
} from './panel-work-distances';
export {
  type HandInput,
  type HandRound,
  type HandSegment,
  handRoundOf,
  type RowPulled,
  rowPulledAt,
} from './panel-work-hand';
export { rowsKeepWay } from './panel-work-lines';
export {
  type RowsDrawn,
  rowsCopyFree,
  rowsQuartered,
  rowsWithKind,
} from './panel-work-many';
export {
  type RowsSet,
  rowNumbersOf,
  rowsMadeAlike,
  rowsNumberHeld,
  rowsNumberSet,
  tooHighForBlocks,
} from './panel-work-numbers';
export type { EmptyAsk } from './panel-work-read';
export { type HandDesign, type HandReady, handReadyOf } from './panel-work-ready';
export { type RoofSunMap, roofSunAt, roofSunMapsOf } from './panel-work-roof-sun';
export { rowsShadeOf } from './panel-work-shade';
export { numberMovesMany } from './panel-work-tables';
export { emptyPlaceOf } from './panel-work-why';
export { type RailStand, railStandsOf } from './rail-stand';
export { rodFloorOf, rodFootOf, rodsOverPanels } from './rod-stand';
