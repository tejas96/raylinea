import type { SiteDataWire } from '@raylinea/contracts';
import type {
  CalendarDay,
  FocusParts,
  GroundBox,
  MeasurementSystem,
  PictureChoice,
  Read,
  RoofDayShade,
  RoofName,
  RoofSunlight,
  SiteFit,
  SiteFitLine,
  SiteLineUp,
  SiteReads,
  SiteSay,
  SnapTargets,
  StairsMoment,
  StepInHand,
  StepPlace,
  StudioDocument,
  StudioView,
  SunChart,
  SunFigure,
  SunlightKey,
  SunShadeFar,
  SunShadeShown,
} from '@raylinea/domain';
import type { BoxInWay } from './box-in-way';
import type { LidarCuts, LidarScreen } from './lidar-view';
import type { LineUpScreen } from './line-up-view';
import type { MeasureDrawn, MeasureScreen } from './measure-view';
import type { ObjectsFeetView } from './objects-feet-view';
import type { ObjectsDrawn, ObjectsScreen } from './objects-screen-view';
import type { PanelsDrawn } from './panels-drawn';
import type { PanelsScreen } from './panels-screen-view';
import type { ResultScreen } from './result-screen-view';
import type { RoadScreen } from './road-screen-view';
import type { RoofModelShown } from './roof-model-shown';
import type { RoofSheetRowMoves, RoofSheetRowsState } from './roof-sheet-rows-view';
import type { RoofMoves, RoofPlaceMoves, RoofStepView } from './roof-step-view';
import type { RoofsPanelMoves, RoofsPanelView } from './roofs-panel-view';
import type { RowsHeldView } from './rows-held-view';
import type { HeightLayer } from './site-layer';
import type { SteelDrawn } from './steel-drawn';
import type { SteelHeldAsk } from './steel-held-ask';
import type { SteelScreen } from './steel-screen-view';
import type { StreetSunlight } from './street-sunlight-view';
import type { SkyFacts, StudioEditing, StudioPicture } from './studio-document-state';
import type { HeldView } from './studio-held-view';
import type { StudioPointing } from './studio-pointing';
import type { StudioSaveState } from './studio-save-queue';
import type { SceneLightView } from './sun-sky-view';
import type { DesignRead } from './use-design-screen';
import type { OwnPictureMoves, OwnPictureView } from './use-own-picture-screen';
import type { RoofSheetMoves, RoofSheetState } from './use-roof-sheet';
import type { StairsMoves, StairsView } from './use-studio-stairs';
import type { SunBarMoves, SunBarState } from './use-sun-bar';
import type { WiringDrawn } from './wiring-drawn';
import type { WiringScreen } from './wiring-screen-view';

/** The studio screen's view model: what its hook assembles for the web and the phone. */

export interface StudioMoves
  extends RoofMoves,
    RoofSheetMoves,
    RoofSheetRowMoves,
    RoofPlaceMoves,
    RoofsPanelMoves,
    StairsMoves,
    SunBarMoves {
  /** Into another step: what is open in this one closes, and the next starts in the top view. */
  toStep(step: StepInHand): void;
  pickPicture(choice: PictureChoice): void;
  /**
   * Draw an Any-shape roof's faces by hand, from its Faces row: in the top view, the next face; a
   * roof standing in its faces has them drawn again.
   */
  drawFaces(roof: number): void;
  undo(): void;
  redo(): void;
  chooseUnits(system: MeasurementSystem): void;
  /** After someone saved first: the design as they left it, read again. */
  openTheirs(): void;
  /** A change that waits, sent now. */
  retry(): void;
  /** The "Picture updated · check the outline" note, seen. */
  pictureChecked(): void;
  /** The "design is full" note put away. */
  closeFull(): void;
  /** The camera's view of the model: the top, the 3D view or a side. */
  see(view: StudioView): void;
  /**
   * Match a corner, from a roof's sheet that says its height may be off: the sheet closes, then the
   * top view, the straight-down picture, and Match a corner's first tap.
   */
  matchCorner(): void;
  /** The three pictures shown or put away. */
  showPictures(open: boolean): void;
  /** The phone's system back (`studioBack`): `false` with nothing open to close. */
  back(): boolean;
}

export interface StudioScreen
  extends RoofStepView,
    RoofSheetState,
    RoofSheetRowsState,
    RoofModelShown,
    RoofsPanelView,
    StairsView {
  readonly read: DesignRead;
  /** `null` until the document is read. */
  readonly document: StudioDocument | null;
  readonly picture: StudioPicture;
  /**
   * The browser could not load the ground plan's wide picture (Google refused it): the studio
   * draws today's sky picture for the rest of this opening.
   */
  readonly refuseGround: () => void;
  readonly own: OwnPictureView; // Your picture and the plan.
  /** The picture the roofs were drawn on is newer now, and the note is not seen yet. */
  readonly pictureUpdated: boolean;
  /**
   * The sky picture's own sharpness and date, for its row in the picture menu, whichever picture
   * shows; `null` while unread or where none.
   */
  readonly skyFacts: SkyFacts | null;
  /**
   * The site's height data and what did not answer, and the height map's
   * read of each drawn roof — `null` until it is read, or with no map.
   */
  readonly site: {
    readonly read: Read<SiteDataWire>;
    readonly reads: SiteReads | null;
    /** The site's buildings and eaves as the magnet reads them. */
    readonly targets?: SnapTargets;
    /** What the bar says of the data; `null` when it says nothing. */
    readonly say: SiteSay | null;
    /** Asks the site data again, after a source did not answer. */
    readonly retry: () => void;
    /** Every area's grids: the scan is built from them. */
    readonly layers: readonly HeightLayer[];
    /** The Heights key's two ends, in metres above the ground; `null` with no heights. */
    readonly key: { readonly lowM: number; readonly highM: number } | null;
    /** The studio's own line-up of the map; `null` where it found none. */
    readonly automatic: SiteLineUp | null;
    readonly sunlight: Readonly<Record<string, RoofSunlight>> | null;
    /** Sunlight on the whole street, as it fills in (S2.6); `null` while Sunlight is off. */
    readonly street: StreetSunlight | null;
    /** The Sunlight key's ends as shares, for the colours; `null` until every roof cell is in. */
    readonly sunlightKey: SunlightKey | null;
    /** The same ends in Sunlight's one unit (kWh/kWp, else the share), for the key's words. */
    readonly sunlightEnds: { readonly low: SunFigure; readonly high: SunFigure } | null;
    /** Sunlight is asked and its roof cells are still on their way. */
    readonly sunlightComing: boolean;
    /** Sunlight's sky light is PVGIS's for the place: its credit stands with the key. */
    readonly sunlightByPvgis: boolean;
    /** The sun chart seen from roof `roof` as drawn, on the one shade model. */
    readonly sunChartOf: (roof: number) => SunChart | null;
    /** Roof `roof`'s shade on a day, read over the whole roof; `null` with no deck on the map. */
    readonly sunShadeOf: (roof: number, on: CalendarDay) => RoofDayShade | null;
    /** How far the map is moved onto the picture: its shadows and the scan follow it. */
    readonly lineUp: SiteLineUp;
    readonly liftMap: (lift: number) => void;
    /** `steps` 10 cm steps the way an arrow points (Shift and a key: ten). */
    readonly nudgeMap: (way: { east: number; north: number }, steps?: number) => void;
    /** The map dragged on the 3D to `to`, metres east and north. */
    readonly dragMap: (to: { east: number; north: number }) => void;
    readonly mapBack: () => void;
    /** Google's straight-down picture is shown in place of the sky picture, for this opening. */
    readonly straightDown: boolean;
    readonly showStraightDown: (on: boolean) => void;
    readonly setFloors: (floorsAbove: number) => void;
    readonly heightOf: (design: StudioDocument, index: number) => number | null;
    /** The one line the open sheet says of the map (board G21, G22); `null` when it says none. */
    readonly fitOf: (
      roof: number,
      metres: number,
    ) => (SiteFit & { readonly line: SiteFitLine }) | null;
  };
  /** Line up the picture: the straight-down picture under the roofs in 2D. */
  readonly lineUp: LineUpScreen;
  /** The road view: the street photo of the house, with the design drawn on it. */
  readonly road: RoadScreen;
  /** The step in hand: a part that acts by it answers for each step (`StepInHand`). */
  readonly step: StepInHand;
  /** The Objects step: what stands on and round the roof. */
  readonly objects: ObjectsScreen;
  /** What the scene draws of it, which a slide or a drag moves. */
  readonly objectsDrawn: ObjectsDrawn;
  /** The Panels step: its picker, its card and the design's panels in one line. */
  readonly panels: PanelsScreen;
  /** What the scene draws of it, which a roof in hand or a dragged row moves. */
  readonly panelsDrawn: PanelsDrawn;
  /** The Structure step: its card, its bar, More and its notes. */
  readonly steel: SteelScreen;
  /** What the scene draws of the steel: the offer in blue glass, or the steel in zinc. */
  readonly steelDrawn: SteelDrawn;
  /** The Wiring step: its offer, its bar and the one part over it. */
  readonly wiring: WiringScreen;
  /** What the scene draws of it, which a dragged inverter or a painted string moves. */
  readonly wiringDrawn: WiringDrawn;
  /** The Result step: its first screen, the BOM, and what the customer sees. */
  readonly result: ResultScreen;
  /** Measure, in every step and view (owner 2026-12-11): its pill and its moves. */
  readonly measure: MeasureScreen;
  /** What the scene draws of Measure: its points, and the point a mouse aims at. */
  readonly measureDrawn: MeasureDrawn;
  /** What a person points at in 3D, and where our house stands, for the camera. */
  readonly pointing: StudioPointing;
  /** LiDAR in the 3D view. */
  readonly lidar: LidarScreen;
  /** Where LiDAR's scan is pressed flat: by the same cut the shade numbers make. */
  readonly lidarCuts: LidarCuts;
  /**
   * The roof the shade line and the sun chart are read for: the roof whose sheet was opened last
   * while it still stands, else the first.
   */
  readonly sunChartRoof: number;
  /** The time strip's shade line: that roof's shade on the day picked, or why it is not known. */
  readonly sunShade: SunShadeShown;
  /** The height map far above or below that roof, which puts its shade in doubt; `null` when near. */
  readonly sunShadeFar: SunShadeFar | null;
  readonly editing: StudioEditing;
  readonly saving: StudioSaveState;
  /**
   * A person's change was refused: its save would pass the api's size limit. Until
   * the next change is kept, or the note is put away.
   */
  readonly designFull: boolean;
  /**
   * A change held for one question, in the step where it was made: it would take steel a person changed
   * by hand, or lay a panel over a walkway. `null` with none.
   */
  readonly steelAsk: SteelHeldAsk | null;
  /**
   * A thing put in the Objects step that a leg now stands on, or that the steel could not be made to
   * check them: said at that step's foot with *Look* or *Try again*, until Structure is
   * opened or × is pressed. `null` with none.
   */
  readonly objectsFeet: ObjectsFeetView | null;
  /**
   * Panels held in a way their roof does not take, said at the Roof step's foot with *Look at the frames*
   * while they stand so, or until × is pressed. `null` with none.
   */
  readonly rowsHeld: RowsHeldView | null;
  /** What a person put over an inverter in this step: red, until one of the two moves. */
  readonly boxInWay: BoxInWay | null;
  /** A change waits, not sent: no connection, or the api did not save it. Leaving loses it. */
  readonly unsent: boolean;
  readonly units: MeasurementSystem;
  readonly rail: readonly StepPlace[];
  readonly canUndo: boolean;
  readonly canRedo: boolean;
  /** How the model is seen now; the studio opens on the flat top view. */
  readonly view: StudioView;
  /** The three pictures are open to pick from. */
  readonly picturesOpen: boolean;
  /**
   * The scene's light: the true sun at the bar's moment, up or down, else the real sun for the site
   * now, or its noon after dark; `null` before the site is placed.
   */
  readonly light: SceneLightView | null;
  /** The time strip: the day and the moment picked, the day's path; closed with no view. */
  readonly sunBar: SunBarState;
  /** The ground the design's roofs cover, which the camera frames; `null` before a roof. */
  readonly fit: GroundBox | null;
  /** How high above the ground the camera looks: the open roof's top, else the ground. */
  readonly fitUpM: number;
  /** The view stays as the bars change (drawing, Roofs, the picker); `null`: it settles mid-room. */
  readonly heldView: HeldView | null;
  /** What the bar says about the stairs when it has nothing else to say; `null` for nothing. */
  readonly stairsMoment: StairsMoment | null;
  /** Each roof's name, by its place in the design: the same list while no name changes. */
  readonly roofNames: readonly RoofName[];
  /** The 3D switch is marked new until the 3D view is first seen. */
  readonly offer3d: boolean;
  /** Which parts show for the job in hand, on a phone-width screen or a wider one (focus mode). */
  focus(phone: boolean): FocusParts;
  readonly moves: StudioMoves;
  readonly ownMoves: OwnPictureMoves;
}
