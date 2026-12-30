/**
 * What stands beside the steel maker: a long bar's join taken out by hand, the walkways a design is offered,
 * and the sloped roofs' part of it: the edge strip where the wind pulls hardest, the raise a walk-under row is
 * offered, a maker's typed parts counted once per roof, the blocks in-roof rows close, the pergolas rows make
 * together, the rail-less slide, and what the sloped roofs' frames say. The kernel's entry hands it on whole; nothing on the index reaches it.
 */

export {
  edgeStripWidthOf,
  inZones,
  panelInZones,
  panelsInZones,
  type RoofZones,
  ridgesOf,
  roofSidesOf,
  roofZonesOf,
  type ZoneLine,
  zonesAlong,
} from './roof-zones';
// Where the join of a long bar goes as a hand takes it out, by the maker's own join places.
export { type JoinDrop, joinDropOf } from './steel-cuts-hand';
export { raiseOf } from './steel-maker-braces';
export { type KitBlock, kitBlocksOf } from './steel-maker-inroof';
export {
  type KitCount,
  type KitUnits,
  kitCountsOf,
  kitUnitsOf,
  makerPartsOf,
  type SteelKit,
  steelKitsOf,
} from './steel-maker-kits';
export { type PergolaPlan, pergolasOf } from './steel-maker-pergola';
export { type ClampPoint, raillessSlideOf } from './steel-maker-railless';
export { type RoofZonesShown, steelZonesOf } from './steel-maker-zones';
export type { RoofAsked, RoofNone, SteelRoofNote } from './steel-said';
export {
  steelLegsOn,
  walkCountsOf,
  walkGuardsOf,
  walkKgAt,
  walkLoadsOf,
} from './steel-walks-loads';
export { walkOffersOf, walksReachOf } from './steel-walks-offers';
export { walkFloorsOf } from './steel-walks-reach';
