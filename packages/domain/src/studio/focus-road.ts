import type { FocusFacts, FocusParts } from './focus-parts';
import { stripAlone } from './focus-strip';
import type { StudioView } from './views';

/**
 * The road view and the studio's parts (part i; board frames 1 to 3 and 20 to 22):
 * where its tool shows, and what steps aside for the street photo.
 */

type RoadFacts = Pick<
  FocusFacts,
  'road' | 'phone' | 'view' | 'hasRoof' | 'sunOpen' | 'sunHeld' | 'lidar'
>;

/**
 * Where the road view lives: the top view and the 3D view (board frame 20). LiDAR is its own way
 * to look at the site, so it closes the road view, as a side view does.
 */
export function roadViewHasPlace(view: StudioView, lidar: boolean): boolean {
  return view === 'top' || (view === '3d' && !lidar);
}

/**
 * The road view asks the camera for one frame of the house with the photo's camera, so the camera
 * and its cone are in sight to drag (board frame 20): in the top view and in 3D, while it is open,
 * on its opening and on each photo walked to: a camera off the house can stand under the photo's
 * box or past the screen's edge, in either view.
 */
export function roadSightAsked(view: StudioView, open: 'closed' | 'beside' | 'big'): boolean {
  return (view === '3d' || view === 'top') && open !== 'closed';
}

/**
 * The street photo beside the design, on a phone: it has the foot alone (the owner's rule for the
 * foot) — across the whole width, with its own × — and the foot's other controls step aside until
 * it closes. A desktop has the room: its tools stay.
 */
export const roadBesideAlone = (facts: Pick<RoadFacts, 'road' | 'phone' | 'view' | 'lidar'>) =>
  facts.road === 'beside' && facts.phone && roadViewHasPlace(facts.view, facts.lidar);

/**
 * The Road view tool stands before the 3D switch in the foot's row, in the top view and the 3D view: it
 * opens and closes the street photo. A person may look at the house before they draw it, so it waits for no
 * roof. It is a way to look at the design, as LiDAR is, so it shows where LiDAR's button would
 * show (`lidar`, before LiDAR's own wait for a roof) and steps aside with it; and it gives way to
 * the street photo's own × on a phone and in the big view.
 */
export function roadToolShown(facts: RoadFacts, lidar: FocusParts['lidar']): boolean {
  if (facts.road === null || !roadViewHasPlace(facts.view, facts.lidar)) return false;
  // On a phone and in the big view the foot's tools are set aside, LiDAR's button with them.
  return lidar === 'shown';
}

/**
 * The street photo big (board frame 3): it brings its own head — ×, the sides, Line up — and its
 * own notes, so every part of the studio's steps aside: the steps and the picture, the tools, Zoom,
 * the compass, the marks on the roofs and the bar. The save mark alone comes back when saving needs
 * the person (`focusOf`).
 */
export const ROAD_BIG: Partial<FocusParts> = {
  stepSwitcher: 'hidden',
  pictureChip: 'hidden',
  pencil: 'hidden',
  roofs: 'hidden',
  magnet: 'hidden',
  undo: 'hidden',
  redo: 'hidden',
  wipe: 'hidden',
  layers: 'hidden',
  zoom: 'hidden',
  compass: 'hidden',
  otherHandles: 'hidden',
  lengthLabels: 'hidden',
  bottomBar: 'hidden',
  lidar: 'hidden',
};

/**
 * The street photo big's own sun (board frame 11): its Sun tool opens the studio's one time strip,
 * and the day's path and the sun stand on the photo. On a phone the strip has the foot alone: the
 * tool and the small design step aside, and the strip's × closes it; a desktop has the room.
 */
export function roadSunParts(
  facts: RoadFacts,
): Pick<FocusParts, 'roadSun' | 'roadDesign' | 'sceneSun'> {
  // The sun lives in 3D; over the street photo big it is the photo's, so the small design keeps none.
  const sceneSun = facts.view !== 'top' && facts.road !== 'big' ? 'shown' : 'hidden';
  if (facts.road !== 'big' || !facts.hasRoof) {
    return { roadSun: 'hidden', roadDesign: 'hidden', sceneSun };
  }
  if (stripAlone(facts)) return { roadSun: 'hidden', roadDesign: 'hidden', sceneSun };
  return { roadSun: facts.sunOpen ? 'on' : 'shown', roadDesign: 'shown', sceneSun };
}
