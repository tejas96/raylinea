import type {
  Coordinate,
  GroundPoint,
  RoadEdgeLine,
  RoadGrip,
  RoadGripRoom,
  RoadNote,
  RoadPhoto,
  RoadScreenPoint,
  RoadSide,
  RoadView,
  SiteLineUp,
} from '@raylinea/domain';
import type { SunSkyDay, SunSkyNow } from './sun-sky-view';

/** A roof's top edge as the road view draws it: its outline at its true place, and its height. */
export interface RoadRoofEdge {
  readonly ring: readonly GroundPoint[];
  readonly topM: number;
}

/** A street photo as the map provider's viewer names it. */
export interface RoadPhotoFound extends Coordinate {
  readonly id: string;
}

/** How the provider's viewer looks at a street photo now, and its box on the screen. */
export interface RoadLook {
  /** Clockwise from north. */
  readonly headingDeg: number;
  /** Up from level. */
  readonly pitchDeg: number;
  readonly zoom: number;
  readonly width: number;
  readonly height: number;
}

/**
 * The studio's one sun on a street photo (board frame 11), in the photo's box: the day picked as
 * runs of one solid path, the other days as faint ghosts, the whole hours, and the sun. A path
 * breaks where it leaves the lens. Far out, so it stands over every tree and roof of the photo.
 */
export interface RoadSky {
  readonly path: readonly (readonly RoadScreenPoint[])[];
  readonly ghosts: readonly (readonly (readonly RoadScreenPoint[])[])[];
  readonly dots: readonly RoadScreenPoint[];
  /** `null` while the sun is down, or out of the photo. */
  readonly sun: RoadScreenPoint | null;
}

/** The sky with nothing of it on the photo: no photo, or no look of the viewer yet. */
export const NO_SKY: RoadSky = { path: [], ghosts: [], dots: [], sun: null };

/** What the road view draws on a photo, for a look of the viewer: asked on every frame it turns. */
export interface RoadDraw {
  /**
   * The roof's top edges on the photo; and, while the house is lined up, the edge a person drags
   * with its grips, in the room they need.
   */
  edges(
    look: RoadLook,
    room: RoadGripRoom,
    lining: boolean,
  ): {
    readonly lines: readonly RoadEdgeLine[];
    /** The panels the photo shows, each as its corners. */
    readonly panels: readonly (readonly RoadScreenPoint[])[];
    readonly lineUp: {
      readonly line: RoadEdgeLine;
      readonly grips: readonly RoadGrip[];
    } | null;
  };
  /** Where grips in hand show now: each at the point of the roof's edge it holds. */
  held(look: RoadLook, grips: readonly RoadGrip[]): readonly RoadScreenPoint[];
  /** The line-up after a grip, taken under a look and a line-up, is dragged to a spot of the photo. */
  dragged(
    from: { readonly look: RoadLook; readonly lineUp: SiteLineUp },
    grip: RoadGrip,
    to: RoadScreenPoint,
  ): SiteLineUp;
  /** Half the angle the photo sees across, at a zoom: the camera's cone on the design. */
  coneHalfDeg(zoom: number): number;
  /** The time strip's sun on the photo, for a look of the viewer: its day and its moment. */
  sky(look: RoadLook, day: SunSkyDay, now: SunSkyNow): RoadSky;
}

/**
 * The road view: the map provider's street photo of the house with the design
 * drawn on it. The screen holds the provider's viewer and tells its answers here; every rule — which
 * photo stands for a side, where the camera stands, what is saved — is this hook's.
 */
export interface RoadScreen {
  /** The road view can open: the site has its pin. A roof need not stand: the house is looked at first. */
  readonly offered: boolean;
  /** What focus mode reads of it: closed, beside the design or big; `null` where it cannot open. */
  readonly focus: 'closed' | 'beside' | 'big' | null;
  readonly view: RoadView;
  /** The design may not stand beside the photo: its own picture, or the grid (the provider's terms). */
  readonly bigOnly: boolean;
  /** The reader may line the house up: an editor, once a roof stands. */
  readonly editor: boolean;
  /** The hint beside the design shows (`roadHintShows`): the foot's start hint waits for it. */
  readonly hintShows: boolean;
  /** The one note the big view says; `null` for none. */
  readonly note: RoadNote;
  /** The line-up in force, live under a drag. */
  readonly lineUp: SiteLineUp;
  /** A person lined this house up. */
  readonly linedUp: boolean;
  /** How far the design is moved under the photo, in metres: the sheet's one figure. */
  readonly movedM: number;
  /** The middle of the roofs; the site's pin before a roof stands. */
  readonly house: GroundPoint | null;
  /** Every roof's top edge, at its true place on the ground. */
  readonly edges: readonly RoadRoofEdge[];
  /** Where the provider is asked for the house's photos, round the roofs or the pin; `null` while closed. */
  readonly asks: readonly Coordinate[] | null;
  /** The photo shown now: the side's own, or the one the person walked to. */
  readonly photo: RoadPhoto | null;
  /** How far a true place lies from where the picture shown draws it: the camera's mark is drawn that far back. */
  readonly drawnShift: GroundPoint;
  /** Where the viewer first looks from the photo shown: at the house, up at the roof's edge. */
  readonly aim: { readonly headingDeg: number; readonly pitchDeg: number } | null;
  /** The street's height under the photo shown, above the site's ground. */
  readonly streetM: number;
  /** The design on the photo, for a look of the viewer. */
  readonly draw: RoadDraw;
  /** A point of the globe on the site's ground, and back: the provider speaks in the first. */
  readonly toGround: (point: Coordinate) => GroundPoint;
  readonly toCoordinate: (point: GroundPoint) => Coordinate;
  readonly moves: RoadMoves;
}

export interface RoadMoves {
  /** The tool: opens beside the design, or big where it may not stand beside it; closes when open. */
  toggle(): void;
  close(): void;
  /** The street photo big, the design small; and back. */
  big(): void;
  beside(): void;
  side(side: RoadSide): void;
  /** The provider answered: every photo it gave, from every ask. None of them: it holds none here. */
  found(photos: readonly RoadPhotoFound[]): void;
  /** The provider did not answer, or refused. */
  failed(): void;
  retry(): void;
  /** The person walked to another photo, in the photo or by the camera on the design. */
  walked(photo: RoadPhotoFound): void;
  lineUp(): void;
  /** Done, × or Esc on the sheet: what was moved stays, and Undo takes it back. */
  done(): void;
  /**
   * A drag of the roof's edge: shown live, and saved once when `done`. `null`: the drag was taken
   * away (a phone's own gesture) — what it showed goes, and nothing is saved.
   */
  drag(lineUp: SiteLineUp | null, done: boolean): void;
  /** One arrow of the sheet: across the photo, or the lift; one Undo step. */
  nudge(right: number, up: number, headingDeg: number): void;
  /** An arrow key: keys pressed close together are one Undo step. */
  key(right: number, up: number, headingDeg: number, steps: number): void;
  /** Back to automatic: the person's line-up goes. */
  reset(): void;
  shutNote(): void;
  /** Put the hint beside the design away. */
  shutHint(): void;
  /** The way back: the sheet, then the big view, then the road view. */
  back(): void;
}
