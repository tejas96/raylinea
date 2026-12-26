export { equatorBearing } from './compass';
export {
  COORDINATE_FAULTS,
  type CoordinateFault,
  type CoordinateRead,
  pinRecordText,
  pinText,
  readCoordinatePair,
  readCoordinates,
  roundPin,
  samePin,
} from './coordinates';
export {
  CORNERS_READ_MAX,
  CORNERS_TOTAL_MAX,
  cornerRoom,
  EMPTY_STUDIO_DOCUMENT,
  lengthHeld,
  type NoPictureReason,
  PICTURE_SCALE_MAX,
  PICTURE_SCALE_MIN,
  type PictureStamp,
  pictureNewerThanDrawn,
  pictureUpdatedOver,
  ROOF_EDGE_TRUSTS,
  ROOFS_MAX,
  ROOFS_READ_MAX,
  type Roof,
  type RoofEdgeTrust,
  type RoofShifts,
  type SetEdgeTrust,
  type ShownPicture,
  SKY_PICTURE_GAPS,
  SKY_PICTURE_SOURCES,
  type SkyPictureGap,
  type SkyPictureRead,
  type SkyPictureSource,
  STUDIO_DOCUMENT_SCHEMA,
  type StudioDocument,
  shownPicture,
} from './document';
export { drawingCopied } from './drawing-copied';
export * from './dxf-pairs';
export * from './dxf-read';
export * from './edit-turn';
export { type FocusFacts, type FocusParts, focusOf, SAVED_MARK_MS } from './focus';
export { FOCUS_JOBS, type FocusJob, focusJobOf, studioJobOf } from './focus-job';
export { roadSightAsked, roadViewHasPlace } from './focus-road';
export { stripHasPlace } from './focus-strip';
export * from './ground';
export * from './history';
export * from './label-layout';
export * from './lidar-gap';
export * from './lidar-pins-laid';
export * from './lidar-say';
export * from './line-up-sheet';
export * from './many-roofs';
export * from './map-systems';
export * from './marks-placed';
export * from './measure';
export * from './object-draw-plan';
export * from './object-families';
export {
  OBJECT_FORMS,
  OBJECT_KEEP_CLEAR_M,
  OBJECT_TABS,
  type ObjectForm,
  type ObjectKindFacts,
  type ObjectModelCost,
  type ObjectShadeBox,
  type ObjectTab,
} from './object-kind-facts';
export * from './object-places';
export * from './objects';
export * from './objects-list';
export { outlineCorners } from './outline-corners';
export * from './own-picture';
export * from './own-picture-acts';
export * from './own-picture-lay';
export * from './panels-index';
export * from './pdf-page-pick';
export * from './picture-lean';
export * from './picture-places';
export {
  PICTURE_CHOICES,
  PICTURE_PLACES,
  type PictureChoice,
  type PicturePlace,
  SKY_PICTURE_VIEWS,
} from './pictures';
export * from './plan-lines';
export * from './plan-outline';
export { planSizedByLength, roofsOnPlan } from './plan-sizing';
export * from './result-index';
export * from './road-camera';
export * from './road-outline';
export * from './road-panels';
export * from './road-sides';
export * from './road-view';
export type {
  DragResult,
  EditRefusal,
  EditResult,
  TurnResult,
} from './roof-check';
export {
  type DraftClose,
  type DraftRefusal,
  type DraftTap,
  draftClose,
  draftClosesAt,
  draftGhost,
  draftTap,
} from './roof-draw';
export type { DrawnFrom } from './roof-drawn-from';
export { cornerAdded, cornerDragged, cornerNearest, cornerRemoved } from './roof-edit';
export {
  type EntryRead,
  entryMetres,
  entryOf,
  entryRead,
  handMetres,
  LENGTH_SLIDE_SHARE,
  type LengthEntry,
  type LengthInHand,
  type LengthSlide,
  lengthAlsoM,
  lengthIsAcross,
  lengthSizesPlan,
  lengthSlide,
  lengthTypedOf,
  pairOf,
  pairOnItsWay,
  sizingResult,
  stepRefused,
  tracedLength,
} from './roof-entry';
export { fullSpanOf, type GuideSpan, guideSpansOf } from './roof-guide-spans';
export * from './roof-hand-faces';
export {
  groundRoofHeightM,
  ROOF_HEIGHT_MAX_M,
  ROOF_HEIGHT_MIN_M,
  ROOF_HEIGHT_SLIDER_MAX_M,
  ROOF_HEIGHT_SLIDER_MIN_M,
  ROOF_HEIGHT_STEP_M,
  type RoofHeightShown,
  type RoofHeightSlide,
  roofHeightKept,
  roofHeightOf,
  roofHeightRefusal,
  roofHeightReset,
  roofHeightSet,
  roofHeightSlide,
  sameRoofHeight,
} from './roof-height';
export * from './roof-length';
export {
  KEY_MOVE_M,
  KEY_TURN_DEGREES,
  roofMoved,
  roofToCentimetre,
  roofTurned,
  TURN_SNAP_DEGREES,
} from './roof-move';
export { penCrossOf, penCrossSpansOf } from './roof-pen-cross';
export { historyWithRiders, withRiders } from './roof-riders';
export type * from './roof-said';
export {
  between,
  CORNER_GAP_M,
  cornerAfter,
  cornerAngle,
  edgeLengths,
  edgesCross,
  innerPoint,
  pointInside,
  ROOF_CORNERS_MAX,
  ROOF_CORNERS_MIN,
  type RoofHandles,
  roofArea,
  roofHandles,
  roofMiddle,
  roofsBox,
  roofsOverlap,
} from './roof-shape';
export { type RoofSheetView, roofSheetOf, roofsWithSheet } from './roof-sheet';
export {
  type Guide,
  magnetOf,
  NO_SNAP_TARGETS,
  type RoofHold,
  type RoofSnap,
  SNAP_M,
  type SnapOwner,
  type Snapped,
  type SnapTargets,
  snapReachM,
  snapTargetsOf,
} from './roof-snap';
export { gripCorner, roofStepAfter } from './roof-step';
export type { DrawFirst } from './roof-step-lines';
export {
  type CornerRef,
  picksPart,
  ROOF_STEP_START,
  type RoofGrip,
  type RoofStepEvent,
  type RoofStepOutcome,
  type RoofStepState,
} from './roof-step-state';
export {
  type DraftEdge,
  type DraftView,
  draftViewOf,
  dragBeforeOf,
  dragTagAt,
  type EdgeView,
  ghostOf,
  type HeldCircle,
  handlesRoofOf,
  heldCircleOf,
  heldCornerOf,
  pickedAngleOf,
  type RoofBar,
  type RoofMarksView,
  roofBarOf,
  roofMarksOf,
  roofStepShown,
  snapMarkOf,
} from './roof-step-view';
export {
  edgeTier,
  roofAreaTier,
  scaleTierOf,
} from './roof-trust';
export {
  type SizeCardArrival,
  sizeCardOnArrival,
  TYPED_SLIDE_MAX_M,
  TYPED_SLIDE_MIN_M,
  type TypedRefusal,
  type TypedResult,
  type TypedSize,
  typedInUnits,
  typedPair,
  typedResult,
  typedRoof,
  typedStart,
} from './roof-type';
export {
  TYPED_SIDES,
  type TypedPlace,
  type TypedSide,
  typedCorners,
  typedPlaceOf,
} from './roof-type-place';
export * from './scene-detail';
export * from './screen-point';
export { boxesMeet, screenRoomOf } from './screen-room';
export * from './site';
export * from './site-data';
export * from './site-form';
export * from './site-heights';
export * from './site-moved';
export * from './site-objects';
export * from './site-say';
export * from './site-shadow-box';
export * from './site-sun';
export * from './site-sun-bar';
export * from './site-sun-pick';
export * from './site-sun-play';
export * from './site-sun-shown';
export * from './site-view';
export * from './sky-ground';
export * from './sky-ground-tiles';
export { boxWithoutStrip, creditStripOf } from './sky-picture-credit';
export * from './steel-index';
export { type StepWalks, undoRedoIn, walkStepOf } from './step-history';
export * from './steps';
export { STUDIO_CHANGES, type StudioChange, studioChangeOf } from './studio-change';
export { SUN_YEAR, type SunPosition, sceneSunAt, sunAt, towardSunOf } from './sun';
export {
  chartAzimuth,
  type SunChartStart,
  sunChartPoints,
  sunChartStartOf,
} from './sun-chart-axis';
export * from './sun-light';
export { type SunViewAsk, type SunViewPose, sunViewFor, VIEW_TILT_PANELS } from './sun-view';
export * from './tag-place';
export { topTagSpot, topTagSpotsOf } from './top-tag-spot';
export * from './true-place';
export * from './undo-slots';
export * from './view-moves';
export { edgeDepthAhead, groundReachPerMetre, type ViewSpread } from './view-reach';
export * from './views';
export * from './vocabulary';
export * from './weather';
export * from './wiring-index';
