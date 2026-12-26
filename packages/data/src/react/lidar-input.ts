import type { SiteDataWire } from '@raylinea/contracts';
import type {
  History,
  LidarEvent,
  LidarView,
  Read,
  RoofFacts,
  RoofSunlight,
  SightAt,
  SiteLineUp,
  SiteReads,
  StepInHand,
  StudioDocument,
  StudioView,
} from '@raylinea/domain';
import type { SiteGrids } from '@raylinea/domain/studio-kernel';
import type { HeightLayer } from './site-layer';
import type { StreetSunlight } from './street-sunlight-view';

/** What LiDAR asks of the studio round it (`useLidar`). */
export interface LidarInput {
  readonly designId: string;
  readonly view: LidarView;
  readonly dispatch: (event: LidarEvent) => void;
  readonly history: History<StudioDocument> | null;
  readonly latest: { current: History<StudioDocument> | null };
  readonly change: (next: History<StudioDocument>) => void;
  /** A system value written in (`historyWithTruePlaces`): not a person's edit, not an Undo step. */
  readonly system: (next: History<StudioDocument>) => void;
  readonly editable: boolean;
  readonly facts: RoofFacts;
  readonly site: {
    readonly read: Read<SiteDataWire>;
    readonly reads: SiteReads | null;
    readonly lineUp: SiteLineUp;
    readonly sunlight: Readonly<Record<string, RoofSunlight>> | null;
    readonly street: StreetSunlight | null;
    readonly layers: readonly HeightLayer[];
    readonly grids: SiteGrids | null;
    readonly liftMap: (lift: number) => void;
    /** The map's drag in hand, shared with the 2D photo's (`useSiteHeights`). */
    readonly preview: SiteLineUp | null;
    readonly previewLineUp: (lineUp: SiteLineUp | null) => void;
    /** Google's straight-down picture shows in the top view. */
    readonly straightDown: boolean;
    readonly showStraightDown: (on: boolean) => void;
  };
  /** Each roof's own height, as it stands now. */
  readonly heights: readonly { readonly metres: number }[];
  /** The studio's roof sheet open; `null` with none. */
  readonly sheet: { readonly roof: number } | null;
  /** The studio's own roof sheet opens on roof `index`. */
  readonly openRoof: (index: number) => void;
  /** The studio's roof sheet closes. */
  readonly closeRoof: () => void;
  readonly undo: () => void;
  /** The camera is in the top view: LiDAR, which is 3D only, turns the view to 3D first. */
  readonly topView: boolean;
  readonly step: StepInHand;
  /** The design as the studio shows it, held values in: LiDAR draws it at its straight-down places. */
  readonly held: StudioDocument | null;
  /** The time bar: always open in LiDAR; closed again with LiDAR when LiDAR opened it. */
  readonly sun: {
    readonly open: boolean;
    readonly openSun: () => void;
    readonly closeSun: () => void;
  };
  readonly see: (view: StudioView) => void;
  /** LiDAR turning on: what is open over the studio (Roofs, a roof's sheet) closes first. */
  readonly closeOpen: () => boolean;
  /** LiDAR turned on: the Objects step closes its job and panel (`lidarOpened`). */
  readonly opened: () => void;
  /** The roof a line of sight meets on the model, read when the tap comes. */
  readonly hitAt: (at: SightAt, beside: SightAt) => number | null;
  /** The studio's magnet is on, as its switch and Alt have it now. */
  readonly magnet: () => boolean;
}
