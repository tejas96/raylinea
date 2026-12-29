/**
 * The design studio's canvas hook, on its own entry: it works a roof's place
 * out with the studio's roof kernel (`@raylinea/domain/studio-kernel`), which the phone app never
 * bundles — the phone shows the studio in a web view. Its view model's types stay on `./react`.
 */

export { type SunShot, sunShotsOf } from './house-sun-shots';
export type { KeptFor } from './kept-change';
export type { GroundOutline } from './site-layer';
export type { PanelAsk, SitePanelsReader } from './site-panels-reader';
export {
  type DrawnOnPiece,
  MAKER_FAILED,
  type MakerFailed,
  type SiteFitReader,
  type SiteLineUpReader,
  SiteReaderProvider,
  type SiteReaders,
  type SiteRoofReader,
  type SiteScanReader,
  type SiteSteelReader,
  type SiteStreetReader,
  type SiteWalksReader,
  type SiteWiringReader,
  type WiringRead,
} from './site-readers';
// A finger on the steel works out the bars on the screen with the maker's own codes.
export { steelBayTapped } from './steel-bay';
export {
  STEEL_FINGER_PX,
  steelBarsNear,
  steelPartsNear,
  steelPartTapped,
} from './steel-pick';
export { steelRodTapped } from './steel-rods-drawn';
export type { PointingLine, SteelScreenOf, StudioPointing } from './studio-pointing';
export { useRoofDresses } from './use-roof-dresses';
export type { SiteSunlightReader } from './use-site-sunlight';
export { useStudioScreen } from './use-studio-screen';
// A finger on a cable's dot, and where a pull of it leads.
export { pointOf, pointsWith } from './wiring-dots';
