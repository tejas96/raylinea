import type { CompassWay } from './compass';
import type { Roof } from './document';
import type { GroundPoint } from './ground';
import type { EditRefusal } from './roof-check';
import type { RoofGoneWith } from './roof-gone';
import type { RoofFacts } from './roof-levels';
import type { RoofMaterial, RoofShape } from './roof-material';
import type { HoleFitter, MeetChoice, RoofMeeting, RoofPlace } from './roof-meeting';
import type { RoofName } from './roof-names';
import type { RoofKind } from './roof-parts';
import type { RoofSnap } from './roof-snap';
import type { StudioStep } from './steps';
import type { StudioChange } from './studio-change';

/**
 * What the roof step's bar says after an act, and what it knows of a
 * roof just placed among the others: the facts its words are chosen from.
 */

/** What the bar says after an act, until the next. */
export type RoofSaid =
  /**
   * A roof closed. `became`: what the studio made of it by how it meets the others, said once on
   * the line with its likely kinds as chips, until the next tap on the model.
   */
  | { readonly kind: 'closed'; readonly became?: RoofBecame }
  /** A person made a roof another kind from its sheet. */
  | { readonly kind: 'made'; readonly roof: number; readonly is: RoofKind; readonly name: RoofName }
  /**
   * A new roof joined with the roof it met: the two are one, with one outline. `apart`: the two as
   * they stood apart and what the line said of the new one, while its chips can still part them.
   */
  | {
      readonly kind: 'joined';
      readonly roof: number;
      readonly name: RoofName;
      readonly apart?: RoofApart;
    }
  /** A hole along a roof's edge became a notch in that roof's outline: the roof it is in now. */
  | { readonly kind: 'notched'; readonly roof: number; readonly name: RoofName }
  /** A new roof cut back to the edge of the roof it lay over, and what it is now. */
  | { readonly kind: 'cut'; readonly became: RoofBecame }
  /** An edit left a roof past the edge of the roof it stands on: it stays, marked to check. */
  | { readonly kind: 'sticks_out'; readonly roof: number; readonly name: RoofName }
  /** A roof dragged clear of the roof it stood on: it is its own roof now. */
  | { readonly kind: 'set_free'; readonly roof: number; readonly name: RoofName }
  /**
   * A side's wall added or taken off, from its dot on the picked roof. `walled`: how many of the
   * roof's `sides` have a wall now.
   */
  | {
      readonly kind: 'side_wall';
      readonly roof: number;
      readonly side: number;
      readonly wall: boolean;
      readonly walled: number;
      readonly sides: number;
    }
  /** What a roof is made of was picked or confirmed: the roof stays picked, and no line is needed. */
  | { readonly kind: 'material_set'; readonly roof: number }
  /** The faces drawn by hand now cover the roof: it stands in its `count` faces. */
  | { readonly kind: 'faces_drawn'; readonly roof: number; readonly count: number }
  /** A roof copied beside itself, with what stands on it; the copy is picked to drag. */
  | { readonly kind: 'copied'; readonly roof: number; readonly of: RoofName }
  | { readonly kind: 'sized' }
  /**
   * One length set: an edge's, a circle's width across, or an edge's with the side across from it, which
   * held the same length and took the new one too — `wasM` is what both were, `wasMeasured` that the other
   * had been measured on site — or an edge's with another set side, which got a length of its own.
   */
  | {
      readonly kind: 'set';
      readonly metres: number;
      readonly measured: boolean;
      readonly of:
        | { readonly kind: 'edge' | 'across' }
        | { readonly kind: 'both'; readonly wasM: number; readonly wasMeasured: boolean }
        | { readonly kind: 'with_side'; readonly wasM: number; readonly nowM: number };
    }
  | { readonly kind: 'corner_moved'; readonly snap: RoofSnap | null }
  | { readonly kind: 'corner_added' }
  | { readonly kind: 'corner_picked' }
  /** A line on a roof picked: its × takes it off, its ends drag. */
  | { readonly kind: 'line_picked' }
  /**
   * A line taken off: the faces either side of it are one. `shape`: with no line left the roof
   * stands in this shape, what its material starts as; `null` while lines are left. `others`: the lines
   * that ended on it went with it.
   */
  | { readonly kind: 'line_removed'; readonly shape: RoofShape | null; readonly others: boolean }
  /** The stairs a person placed, taken off; `guessed`: a stair room's own guess stands in their place. */
  | { readonly kind: 'stairs_removed'; readonly guessed: boolean }
  /** The studio's own guess of the stairs tapped: nobody placed it, so there is nothing to take off. */
  | { readonly kind: 'stairs_guess' }
  /** A face drawn by hand turned by its arrow, `face` its number: it goes down that way now. */
  | { readonly kind: 'face_turned'; readonly face: number; readonly way: CompassWay }
  /** A line's end dragged along the edge or line it sits on. */
  | { readonly kind: 'line_moved' }
  /** Round tapped: the run of sides is one round side. */
  | { readonly kind: 'made_round'; readonly roof: number; readonly full: boolean }
  /** A round side's handle let go: more round, less round, or straight again. */
  | { readonly kind: 'round_bent'; readonly straight: boolean }
  /** `at`: where the corner stood, which shrinks away there as its edges join. */
  | { readonly kind: 'corner_removed'; readonly at: GroundPoint }
  | { readonly kind: 'roof_moved' }
  | { readonly kind: 'roof_turned'; readonly degrees: number }
  /**
   * Undo or Redo walked the design's history: the bar names it, and what it changed; `step`: the step that
   * made the change where it is another one, `null` for the step in hand. Result is always named.
   * `changes`: how many changes the design held as it was said; with another number it is of another moment.
   */
  | {
      readonly kind: 'undone' | 'redone';
      readonly change: StudioChange;
      readonly step: StudioStep | null;
      readonly changes: number;
    }
  /** Undo or Redo would change what a later step made, which this step does not show: it waits there. */
  | {
      readonly kind: 'walk_waits';
      readonly undone: boolean;
      readonly step: StudioStep;
      readonly changes: number;
      /** Each press is answered: the same words again are a new thing said. */
      readonly press: number;
    }
  /** A roof picked from its 3D sheet, to fix its outline here: its height, in metres. */
  | {
      readonly kind: 'roof_picked';
      readonly roof: number;
      readonly metres: number;
      /** What the roof is called; absent, it is said by its place in the design. */
      readonly name?: RoofName;
    }
  /** A drawing stopped with corners placed or lines left loose; Undo takes it up again. */
  | { readonly kind: 'drawing_stopped' }
  /** A roof deleted, with what stood on it; Undo brings it back. `was`: what it was called. */
  | { readonly kind: 'roof_deleted'; readonly was: RoofName; readonly gone: RoofGoneWith }
  /** A typed roof placed: on the sky picture it is dragged onto the house next. */
  | {
      readonly kind: 'placed';
      readonly onPicture: boolean;
      /** The roof it was placed beside; `null`: on the pin. */
      readonly beside: number | null;
    }
  /** A drag let go with a fault: the roof went back. */
  | { readonly kind: 'went_back'; readonly fault: EditRefusal }
  | { readonly kind: 'refused'; readonly refusal: EditRefusal };

/** What a new roof became when it closed, and the chips that fix a wrong guess. */
export interface RoofBecame {
  readonly roof: number;
  /** That roof's own name in the design: the line holds only while the roof there is this one. */
  readonly id: string;
  readonly place: RoofPlace;
  readonly is: RoofKind;
  /** A person said what it is: the line tells it, and asks nothing. */
  readonly byPerson: boolean;
  /** The roof it stands on or is part of, by its place in the design. */
  readonly on: number | null;
  /** What it is called, what the roof it goes with or meets is called, and how high it stands on it. */
  readonly name: RoofName;
  readonly beside: RoofName | null;
  readonly aboveM: number | null;
  readonly choices: readonly MeetChoice[];
  readonly joinWith: number | null;
  /** It lies over the roof under it in more than one piece: across both arms of a C. */
  readonly across: boolean;
  readonly toCheck: boolean;
  /**
   * What the Objects step had it drawn as and it could not be: a stair room off every roof, or a thing
   * lower than the lowest roof; `null` where it stands as drawn, or once a person picked its kind.
   */
  readonly unlike: 'off_roof' | 'raised' | null;
}

/** Two roofs Join made one, as they stood apart: a kind's chip puts them back. */
export interface RoofApart {
  readonly fresh: Roof;
  readonly met: Roof;
  readonly became: RoofBecame;
  /** The one roof Join made: a chip parts it only while it stands as Join left it. */
  readonly joined: Roof;
}

/** How a new roof meets the others and the market's roof facts: what places it when it closes. */
export interface RoofPlacing {
  readonly meeting: RoofMeeting;
  readonly facts: RoofFacts;
  /** What the host knows the site's roof is made of: the design's first roof starts as it. */
  readonly siteMaterial?: RoofMaterial;
  /** How a roof placed as a hole fits the roof it is cut in. */
  readonly fitHole: HoleFitter;
}
