/**
 * The sloped roofs' part of the steel maker: the edge strip where the wind pulls
 * hardest, the raise a walk-under row is offered, a maker's typed parts counted once per roof, the
 * blocks in-roof rows close, the pergolas rows make together, the rail-less slide, and what the sloped
 * roofs' frames say. The kernel's entry hands it on whole; nothing on the index reaches it.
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
