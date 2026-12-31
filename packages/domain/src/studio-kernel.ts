/**
 * @raylinea/domain/studio-kernel — the design studio's roof geometry.
 *
 * The kernel builds a roof's faces on any outline, joins roofs and cuts them out of each other,
 * and moves an outline in. It is heavy next to the rest of the studio's logic and carries the one
 * shape library the studio uses, so it has an entry of its own: the index every device bundles
 * never reaches it (dependency-cruiser `roof-kernel-has-its-own-entry`), and the phone, which
 * opens the studio as a page of the web app, never bundles it.
 *
 * The site maths lives here too: the height map read onto the site, the roof fit, the
 * outlines and eaves, the line-up, the skyline and the sunlight — heavy, and run by the server and
 * the studio's Web Worker alone.
 *
 * The Structure step's steel maker lives here too: from the rows to every bar, foot and
 * bolt, the cut plan, the weight on each foot and the checker — run by the studio's Web Worker, and by the server for
 * the drawings. So do
 * the walkways it offers and the panels each brings in reach (`walkOffersOf`); the page counts those in
 * reach again as each is ticked (`walksReachOf`). The lanes a walkway keeps to are on the index, where
 * one drawn by hand snaps to them.
 *
 * So does the Wiring step's maker: the strings of a roof on any number of inverters, where
 * those stand, and the ways of the cables. What a hand does to a string and what is wrong with one are on
 * the index: the page answers each tap itself.
 *
 * And the count of the BOM (`bomOf`), which reads what those makers worked out, with what a person changes of it
 * laid on top (`bomWith`), the acts that change it, and each line as the thing that is bought (`boughtOf`):
 * the shapes of all are on the index. And what a proposal takes of the design (`proposedOf`), with its shapes. And
 * the drawings (`drawingPagesOf`), what of them is not as it was in an older version (`drawnSetOf`), their CAD file,
 * the design basis report (`basisOf`), the papers for after the build (`handoverOf`), and the steps a server works out
 * for them (`stepsWorkedOf`); the marks and the words of a drawing, and which kind a sheet is, are on the index too.
 *
 * Belongs here: the studio's pure maths that the index may not carry. Never here: a reducer, a view model, anything a screen of the
 * phone app needs.
 */

export { boughtOf } from './catalog/bom-rates';
export {
  BATTERY_PART,
  type CountedDesign,
  designSizeOf,
  extraNamed,
  type ProposedDesign,
  proposedOf,
} from './proposals/design-proposed';
export * from './studio/bom-index';
export * from './studio/drawing-kernel';
export * from './studio/objects-kernel';
export * from './studio/panels-kernel';
export { roadSees, roofEdgePoints, streetLevelAt } from './studio/road-sight';
export {
  type BuildingScanFit,
  buildingsOf,
  type DrawnBuilding,
  draggedOntoScan,
  roofIsFlat,
  roofsMoved,
  SCAN_PULL_M,
} from './studio/roof-buildings';
export { roofBuilt, roofFormOf, roofSlopeDeg } from './studio/roof-built';
export {
  roofLengthsMeasuredTo,
  roofParapetAllRound,
  roofParapetBuilt,
  roofShapePicked,
  roofSideEnded,
  roofSideMarked,
  roofSideWallFollows,
} from './studio/roof-choices';
export {
  type CutRoofs,
  cutInto,
  facesWithout,
  type HandFace,
  handFaces,
  movedIn,
  upOn,
} from './studio/roof-cuts';
export { type FaceOutline, JOG_M, outlineForFaces } from './studio/roof-face-outline';
export {
  type BuiltFace,
  type BuiltRoof,
  type FaceCorner,
  type FaceEdge,
  facesFromSides,
  riseOf,
  type ShapedRing,
  type SideShape,
} from './studio/roof-faces';
export {
  type FormedRoof,
  gableEnds,
  longestSide,
  type RoofForm,
  roofFormed,
  type SideOwn,
} from './studio/roof-forms';
export {
  roofAreaM2,
  roofGround,
  roofSurfaceM2,
  roofsAreaM2,
} from './studio/roof-free-ground';
export {
  handFaceClosed,
  handFaceLowSet,
  handFaceLowSideOf,
  handFaceRowsOf,
  handFaceSlopeSet,
  handFacesCleared,
} from './studio/roof-hand-face-set';
export { roofHitOf, roofPointOn } from './studio/roof-hit';
export { type HoleMeets, holeFitOf, holeMeets } from './studio/roof-hole-fit';
export {
  LEVEL_M,
  type RoofFacts,
  roofFloorM,
  roofHasWalls,
  roofMaterialNow,
  roofOwnHeightM,
  roofShapeNow,
  roofSloped,
} from './studio/roof-levels';
export {
  handFaceTurned,
  type RoofLineFinished,
  type RoofLineRefusal,
  roofLineEndMoved,
  roofLineFinished,
  roofLineRemoved,
} from './studio/roof-line-set';
export { roofListOf, roofListWithUnclear } from './studio/roof-list-build';
export {
  cutToEdge,
  HOLE_MAX_M2,
  HOLE_SIDE_MAX_M,
  meetingOf,
  outlineJoined,
  STAIR_ROOM_MAX_M2,
} from './studio/roof-meet';
export { meetingOfRoof, roofCutToEdge } from './studio/roof-meet-standing';
export {
  type EdgeState,
  type EdgeStretch,
  edgesOf,
  type ParapetNow,
  parapetNow,
} from './studio/roof-open-edges';
export { parapetInsidesOf } from './studio/roof-parapet-inside';
export {
  type FlatShape,
  joined,
  MET_M,
  metWith,
  ringAreaM2,
  type Stretch,
  shapeArea,
  shapeOf,
  shapesArea,
  shared,
  stretchesTaken,
  without,
} from './studio/roof-polygons';
export type { ProfilePart, StandingWall } from './studio/roof-profile';
export { roofSceneOf } from './studio/roof-scene-build';
export { sceneMotionOf } from './studio/roof-scene-motion';
export { setbackLines } from './studio/roof-setback';
export { type HeightSlide, roofSheetRowsOf } from './studio/roof-sheet-build';
export {
  bearingsApart,
  COMPASS_WAYS,
  type CompassWay,
  compassOf,
  formPicksOf,
  gableTurnedFor,
  glassSideOf,
  type LowSide,
  lowSideOf,
  sideBearing,
} from './studio/roof-slope-way';
export { roofTopMarksOf } from './studio/roof-top-marks-build';
export { outlinesApart, SAME_BUILDING_M } from './studio/roof-touch';
export { touchedBy } from './studio/roof-touched';
export { roofNumberOf } from './studio/roof-values';
export { roofNumberReset, roofNumberSet } from './studio/roof-values-set';
export { type RoofsWorked, roofsWorked, type WorkedBefore } from './studio/roof-worked';
export { sideSheetRowsOf } from './studio/side-sheet-build';
export { eavesOf } from './studio/site-eaves';
export {
  cellMiddle,
  cellsInside,
  distanceToRing,
  type GridCell,
  gridCoarsened,
  gridCut,
  gridFromWire,
  gridToWire,
  type HeightGrid,
  heightAt,
  type MaskGrid,
  median,
  onBuilding,
  percentile,
} from './studio/site-grid';
export { groundUnder } from './studio/site-ground';
export {
  CALL_RADIUS_MAX_M,
  PLAIN_RADIUS_MAX_M,
  RADIUS_STEP_M,
  type RoofGroup,
  roofGroupsOf,
  siteShownBoxOf,
  snappedRadius,
} from './studio/site-groups';
export {
  CUT_CELL_M,
  cutsSparingBuildings,
  cutsWithGround,
  mapCutOf,
  mapCutsOf,
  mapCutTopOf,
  type PlacedCells,
  placedCellsOf,
  type RoofCut,
  roofCutsOf,
} from './studio/site-map-cut';
export { buildingOutlinesOf, squaredRing } from './studio/site-outline';
export {
  type PlaneFit,
  planeFacingDeg,
  planeFit,
  planeFitTwice,
  planeHeightAt,
  planeSlopeDeg,
} from './studio/site-plane';
export {
  greyOf,
  nearBoxOf,
  pinBuildingOf,
  rasterBox,
  rasterOnGround,
  type SiteRead,
  siteReadOf,
  type UtmRaster,
} from './studio/site-read';
export { FIT_CLEAR_RMSE_M, mapHeightInside, type RoofFit, roofFitOf } from './studio/site-roof-fit';
export {
  type OwnBuilding,
  ownBuildingsOf,
  roofDataReadsOf,
  roofGroundsOf,
  roofsSunlightOf,
  type SiteGrids,
  siteGridsOf,
} from './studio/site-roof-reads';
export {
  roofDayShadeOf,
  roofShadeEyesOf,
  roofSkylinesOf,
} from './studio/site-roof-shade';
export { SCAN_REACH_M, scanFitsOf, sureShiftOf } from './studio/site-scan-fit';
export {
  SCAN_TRIANGLES_MAX,
  type ScanLayer,
  type ScanMesh,
  scanMeshOf,
  scanThinning,
} from './studio/site-scan-mesh';
export {
  type ScanTapped,
  scanBuildingReadOf,
  scanPointAt,
  scanTappedOf,
} from './studio/site-scan-tap';
export {
  automaticLineUpOf,
  greyOnGrid,
  type PictureGrid,
  type PicturePixels,
  type PictureShift,
  pictureFromWire,
  pictureShiftOf,
  pictureToWire,
  SHIFT_REACH_M,
  SHIFT_STEP_M,
} from './studio/site-shift';
export { SKY_SHARE_ASSUMED, type SkyLight, skyLightOf } from './studio/site-sky-light';
export {
  type Eye,
  layerAt,
  SKYLINE_STEP_DEG,
  type Skyline,
  type SkylineGround,
  SUN_REACH_M,
  shadeStretches,
  skylineAt,
  skylineAtBearing,
  skylineFromSouthBearings,
  skylinesJoined,
} from './studio/site-skyline';
export {
  roofCellsOf,
  type StreetBox,
  type StreetSunlightBand,
  streetBoxOf,
  streetSunlightOf,
} from './studio/site-street-sunlight';
export {
  chartEyeOf,
  type DrawnRoofs,
  roofEyeAt,
  SUN_EYE_M,
  type SunBlockers,
  siteBlockersOf,
  sunBlockersOf,
} from './studio/site-sun-blockers';
export { sunChartOf } from './studio/site-sun-chart';
export {
  roofSunlightOf,
  type SunSample,
  seenFrom,
  skyViewOf,
  sunlightSpread,
  sunShareOf,
  sunSharesOf,
  yearSunSamples,
} from './studio/site-sunlight';
export { type UtmPoint, type UtmZone, utmOf, utmZoneOfEpsg } from './studio/site-utm';
export * from './studio/steel-kernel';
export * from './studio/steel-maker-kernel';
export * from './studio/wiring-kernel';
