import type { StudioDocument } from './document';
import type { GroundPoint } from './ground';
import type { History } from './history';
import { objectsSizedWith } from './object-places';
import { objectsRiding } from './objects-ride';
import { panelPoints } from './panel-places';
import { panelsRiding, panelsSizedWith, panelsTidied } from './panels-ride';
import { pastReach } from './roof-check';
import { steelPoints } from './steel-places';
import { steelKeptInStep, steelRiding, steelSizedWith } from './steel-ride';
import { steelTidied } from './steel-tidied';
import type { WiringRules } from './wiring-lengths';
import { onMeter } from './wiring-phases';
import { wiringPoints } from './wiring-places';
import { wiringRiding, wiringSizedWith } from './wiring-ride';
import { wiringTidied } from './wiring-tidied';

/**
 * What stands on a roof goes with it, in the same change, so one Undo brings both back: the things
 * of the Objects step, the panels, the steel's places and the inverters.
 */

/** The design after a change, what stands on each roof gone with it. */
export function withRiders(before: StudioDocument, after: StudioDocument): StudioDocument {
  return wiringRiding(
    before,
    steelRiding(before, panelsRiding(before, objectsRiding(before, after))),
  );
}

/** The design with its wiring as the site's meter makes it: what stays keeps the phase it is shown on. */
function withMeter(document: StudioDocument, phases: 1 | 3 | null): StudioDocument {
  if (document.wiring === undefined) return document;
  const wiring = onMeter(document.wiring, phases);
  return wiring === document.wiring ? document : { ...document, wiring };
}

/**
 * A new step of the history with what stands on each roof gone with it, counted from the state shown
 * when the change was made. An Undo or a Redo hands back a state as it was saved, and is left as it is.
 */
export function historyWithRiders(
  before: History<StudioDocument> | null,
  next: History<StudioDocument>,
  rules: WiringRules,
  /** The phases of the site's meter; `null` while nobody told them. */
  phases: 1 | 3 | null,
): History<StudioDocument> {
  if (before === null) return next;
  if (next.present === before.past.at(-1) || next.present === before.future[0]) return next;
  const ridden = steelTidied(panelsTidied(withRiders(before.present, next.present)));
  const present = wiringTidied(withMeter(ridden, phases), rules);
  return present === next.present ? next : { ...next, present };
}

/**
 * The design with what stands on `roofs`, by id, stretched with them by a first true length; with
 * `withGround`, what a person put on the ground too.
 */
export function ridersSizedWith(
  document: StudioDocument,
  roofs: ReadonlySet<string>,
  scaled: (point: GroundPoint) => GroundPoint,
  withGround: boolean,
): StudioDocument {
  const panels = panelsSizedWith(
    objectsSizedWith(document, roofs, scaled, withGround),
    roofs,
    scaled,
  );
  const steel = steelKeptInStep(document, steelSizedWith(panels, roofs, scaled));
  return wiringSizedWith(steel, roofs, scaled, withGround);
}

/** Whether a thing, a panel, or a place of the steel or the wiring stands past the site's reach, where no save takes it. */
export function ridersPastReach({
  objects = [],
  panels,
  steel,
  wiring,
}: Pick<StudioDocument, 'objects' | 'panels' | 'steel' | 'wiring'>): boolean {
  return (
    objects.some((object) => pastReach(object.at) || (object.outline ?? []).some(pastReach)) ||
    (panels !== undefined && panelPoints(panels).some(pastReach)) ||
    (steel !== undefined && steelPoints(steel, panels?.rows ?? []).some(pastReach)) ||
    (wiring !== undefined && wiringPoints(wiring).some(pastReach))
  );
}
