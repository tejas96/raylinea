import type { CompassWay } from './compass';
import type { DrawingPage } from './drawing-marks';
import type { RoofName } from './roof-names';
import type { Stored } from './roof-parts';
import type { ObjectKind } from './site-objects';
import type { DrawingCode } from './vocabulary';

/**
 * What the drawings of a design are for, and what is not as it was in the ones that the crew built from. Kept away from
 * the kernel: a server stores it, a screen says it.
 */

/** What the drawings say they are, in the order of a job. */
export const DRAWING_STAGES = ['approval', 'construction', 'as_built'] as const;
export type DrawingStage = (typeof DRAWING_STAGES)[number];

/**
 * What the sheets of a design as it stands say: one that changed since its version for construction is for approval,
 * because the crew never builds from a sheet that nobody gave to it.
 */
export const stageOnSheets = <Stage extends Stored<DrawingStage>>(
  stage: Stage,
  changed: boolean,
): Stage | 'approval' => (stage === 'construction' && changed ? 'approval' : stage);

/** A change that a person wrote, because the design cannot show it. */
export interface SiteChange {
  readonly text: string;
  /** The drawings that it is about. */
  readonly codes: readonly Stored<DrawingCode>[];
}
export const SITE_CHANGE_TEXT_MAX = 200;
export const SITE_CHANGES_MAX = 60;

/**
 * What of a design a line is about. `steel`: that of a table. `guards`: the rails, the lifelines and the ways up.
 * `values`: what is only worked out from the others.
 */
export type BuiltWhat =
  | { readonly is: 'roof'; readonly name: RoofName }
  | { readonly is: 'thing'; readonly kind: ObjectKind }
  | { readonly is: 'table' | 'steel' | 'walkway' | 'inverter' | 'battery' | 'string' }
  /** `site`: its place, its supply and its power company. */
  | { readonly is: 'panels' | 'guards' | 'steel_round' | 'wiring_round' | 'site' }
  | { readonly is: 'values' };

/** In metres. `least` and `most` are one number where all of them are alike. */
interface BuiltBy {
  readonly least: number;
  readonly most: number;
}

export type BuiltHow =
  | { readonly is: 'new' | 'gone' | 'changed' }
  /** `way`: `null` where they went different ways. */
  | ({ readonly is: 'moved'; readonly way: CompassWay | null } & BuiltBy)
  | ({ readonly is: 'longer' | 'shorter' } & BuiltBy);

/** One line of what is not as it was in the drawings that the crew built from. */
export interface ChangeSaid {
  readonly what: BuiltWhat;
  /** What the studio calls them by; one that is gone as those drawings called it. Empty: there is only one. */
  readonly numbers: readonly number[];
  readonly how: BuiltHow;
}
export interface BuiltChange extends ChangeSaid {
  /** The drawings that show it. */
  readonly codes: readonly DrawingCode[];
  /** Each of them has a cloud; `false`: one of them is new itself, and has none. */
  readonly clouded: boolean;
}

/** The version that the changes are counted from: the crew built from its drawings. */
export interface BuiltSince {
  readonly version: number;
  /** The day it was said to be for construction. */
  readonly day: string | number;
}

/** All that the drawings as built say of what changed. */
export interface ChangesTold {
  /** `null`: no version was for construction, so nothing tells what changed. */
  readonly inDesign: {
    readonly since: BuiltSince;
    readonly changes: readonly BuiltChange[];
  } | null;
  readonly byHand: readonly SiteChange[];
}

/** The drawings of a design in their order; `told`: only as built, what changed. */
export interface DrawnSet {
  readonly pages: readonly DrawingPage[];
  readonly told: ChangesTold | null;
}
