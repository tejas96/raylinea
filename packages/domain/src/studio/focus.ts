import { atTheFoot, ROOFS_ON_PHONE } from './focus-foot';
import type { FocusJob } from './focus-job';
import { LINE_UP_JOBS } from './focus-line-up';
import { measureToolOf, measuringParts } from './focus-measure';
import type { FocusFacts, FocusParts } from './focus-parts';
import { ROAD_BIG, roadBesideAlone, roadSunParts, roadToolShown } from './focus-road';
import { stepParts } from './focus-steps';
import { stripAlone, sunToolShown } from './focus-strip';

export type { FocusFacts, FocusParts } from './focus-parts';

/**
 * Focus mode: while a person does one job — draws, drags, sets a length or
 * has a roof's sheet open — every part of the studio that job does not use steps aside, and comes
 * back when the job ends. In the top view the picture never hides: a job keeps its thumb. The 3D
 * view's head keeps only the save mark and the compass, and LiDAR keeps only what
 * it needs. The screen fades each part in and out; this file alone decides which.
 */

/**
 * How long the save mark's Saved check shows after a save lands; then it steps away. A state that
 * needs the person shows until it is put right.
 */
export const SAVED_MARK_MS = 1_500;

/** A job's parts: the sun, the road view's tool and the 3D view's × follow from them (`focusOf`), never set by a job. */
type JobParts = Omit<
  FocusParts,
  'sun' | 'closeThreeD' | 'road' | 'roadSun' | 'roadDesign' | 'sceneSun' | 'measure'
>;

const LOOKING_TOP: JobParts = {
  stepSwitcher: 'shown',
  pictureChip: 'shown',
  pencil: 'shown',
  roofs: 'shown',
  magnet: 'picked',
  undo: 'shown',
  redo: 'shown',
  wipe: 'hidden',
  layers: 'shown',
  zoom: 'shown',
  compass: 'shown',
  otherHandles: 'picked',
  lengthLabels: 'all',
  bottomBar: 'main',
  lidar: 'shown',
};

/** What a job keeps in the top view; the rest of the parts are the looking ones. */
const IN_A_JOB: Record<
  Exclude<FocusJob, 'looking' | 'sheet' | 'roofs' | 'menu'>,
  Partial<FocusParts>
> = {
  drawing: {
    stepSwitcher: 'hidden',
    pictureChip: 'thumb',
    roofs: 'hidden',
    pencil: 'filled',
    magnet: 'shown',
    undo: 'shown',
    redo: 'hidden',
    wipe: 'shown',
    layers: 'hidden',
    zoom: 'hidden',
    otherHandles: 'hidden',
    lengthLabels: 'draft',
    bottomBar: 'drawing',
  },
  dragging: {
    stepSwitcher: 'hidden',
    pictureChip: 'thumb',
    roofs: 'hidden',
    pencil: 'hidden',
    magnet: 'hidden',
    undo: 'hidden',
    redo: 'hidden',
    layers: 'hidden',
    zoom: 'hidden',
    otherHandles: 'hidden',
    bottomBar: 'status',
  },
  moving: {
    stepSwitcher: 'hidden',
    pictureChip: 'thumb',
    roofs: 'hidden',
    pencil: 'hidden',
    magnet: 'hidden',
    undo: 'hidden',
    redo: 'hidden',
    layers: 'hidden',
    zoom: 'hidden',
    otherHandles: 'hidden',
    bottomBar: 'status',
  },
  sizing: {
    stepSwitcher: 'hidden',
    pictureChip: 'thumb',
    roofs: 'hidden',
    pencil: 'hidden',
    magnet: 'hidden',
    undo: 'hidden',
    redo: 'hidden',
    layers: 'hidden',
    zoom: 'hidden',
    otherHandles: 'hidden',
    // The bar's status line stays on every screen: a refused step says why there.
    bottomBar: 'status',
  },
  // Type the size (part c): the card holds the numbers and their refusal; the foot is the slim pill
  // with Place roof. Undo and Redo step aside: the rectangle is not in the history until placed.
  typing: {
    stepSwitcher: 'hidden',
    pictureChip: 'thumb',
    roofs: 'hidden',
    pencil: 'hidden',
    magnet: 'hidden',
    undo: 'hidden',
    redo: 'hidden',
    layers: 'hidden',
    otherHandles: 'hidden',
    // The rectangle's own lengths show; the other roofs' would crowd it at a shared wall.
    lengthLabels: 'draft',
    bottomBar: 'drawing',
  },
  ...LINE_UP_JOBS,
  // Your picture's card: the card is the job — its picture shows,
  // the picture steps down to its thumb, the foot is the slim pill; Undo and the pencil stay.
  picture: {
    stepSwitcher: 'mark',
    pictureChip: 'thumb',
    otherHandles: 'hidden',
    bottomBar: 'drawing',
  },
};

/**
 * The 3D view holds no handle and no length label; its head keeps the save
 * mark and the compass alone — the steps and the picture are the top view's.
 */
const IN_3D: Partial<FocusParts> = {
  stepSwitcher: 'mark',
  pictureChip: 'hidden',
  magnet: 'hidden',
  otherHandles: 'hidden',
  lengthLabels: 'hidden',
};

/**
 * LiDAR on (board frame 5): only what LiDAR needs — Undo and Redo once something
 * changed; Sun; the compass; Zoom in and Zoom out, the one way to zoom that needs no wheel and no
 * second finger. Neither the 2D switch nor the LiDAR button: LiDAR's own × leaves it. No save mark
 * unless saving needs the person, no Roofs, no View; its own head and foot.
 */
const WITH_LIDAR: Partial<FocusParts> = {
  stepSwitcher: 'hidden',
  pictureChip: 'hidden',
  pencil: 'hidden',
  roofs: 'hidden',
  magnet: 'hidden',
  wipe: 'hidden',
  layers: 'hidden',
  otherHandles: 'hidden',
  lengthLabels: 'hidden',
  bottomBar: 'hidden',
  lidar: 'hidden',
};

const EDIT_PARTS: Partial<FocusParts> = {
  magnet: 'hidden',
  wipe: 'hidden',
  undo: 'hidden',
  redo: 'hidden',
  otherHandles: 'hidden',
};

/** The jobs a reader may open too: they only show. */
const OPEN_TO_READERS: readonly FocusJob[] = ['roofs', 'menu'];

/** A job's parts in the 3D view, off LiDAR: the looking ones, less what 3D never holds. */
function partsIn3d(facts: FocusFacts, job: FocusJob, roofs: Partial<FocusParts>): JobParts {
  const sheet: Partial<FocusParts> =
    job === 'sheet' ? { layers: 'shown', lidar: 'hidden', bottomBar: 'hidden' } : {};
  // The street photo big is its own screen here too (board frame 22).
  if (facts.road === 'big') return { ...LOOKING_TOP, ...ROAD_BIG };
  // The strip, or the street photo beside the design on a phone (board frame 20), takes the tools'
  // place as a sheet does, but the 3D view's × stays with it.
  const alone = (stripAlone(facts) || roadBesideAlone(facts)) && job === 'looking';
  const strip: Partial<FocusParts> = alone ? { ...ROOFS_ON_PHONE, layers: 'shown' } : {};
  return { ...LOOKING_TOP, ...IN_3D, ...sheet, ...roofs, ...strip };
}

/** A job's parts in the top view, where the road view lives too. */
function partsInTop(facts: FocusFacts, job: FocusJob, roofs: Partial<FocusParts>): JobParts {
  // The street photo big is its own screen: the studio's parts step aside, as they do for LiDAR.
  if (facts.road === 'big') return { ...LOOKING_TOP, ...ROAD_BIG };
  if (job === 'roofs' || job === 'sheet' || job === 'menu') return { ...LOOKING_TOP, ...roofs };
  // On a phone the street photo holds the foot alone: the foot's tools step aside until it closes.
  if (job === 'looking') {
    return roadBesideAlone(facts) ? { ...LOOKING_TOP, ...ROOFS_ON_PHONE } : LOOKING_TOP;
  }
  const parts = { ...LOOKING_TOP, lidar: 'hidden' as const, ...IN_A_JOB[job] };
  // On a phone a slider or keyboard takes the low screen; the line-up sheet spans the foot.
  if (!facts.phone) return parts;
  if (job === 'lining_up') return { ...parts, ...ROOFS_ON_PHONE };
  return job === 'sizing' || job === 'typing' ? { ...parts, compass: 'hidden' } : parts;
}

function partsOfJob(facts: FocusFacts): JobParts {
  if (facts.lidar && facts.view !== 'top') {
    // LiDAR's column stands at the top; only Zoom is at the foot, and gives it to the strip, the
    // rows or LiDAR's waiting line.
    const footTaken = stripAlone(facts) || facts.lidarFoot;
    return { ...LOOKING_TOP, ...WITH_LIDAR, zoom: footTaken ? 'hidden' : 'shown' };
  }
  const job = facts.canEdit || OPEN_TO_READERS.includes(facts.job) ? facts.job : 'looking';
  const roofs = atTheFoot(job, facts.phone);
  return facts.view !== 'top' ? partsIn3d(facts, job, roofs) : partsInTop(facts, job, roofs);
}

/**
 * The 3D view draws nothing: no pencil. Its × at the head's start takes the 2D switch's place;
 * LiDAR has its own ×, which closes LiDAR first. The × follows the
 * switch the job gives, `jobLayers`: with every roof gone the switch to 3D waits, but the way back
 * out of 3D never does.
 */
function threeDPartsOf(
  facts: FocusFacts,
  pencil: FocusParts['pencil'],
  { layers, jobLayers }: { layers: FocusParts['layers']; jobLayers: FocusParts['layers'] },
  inLidar: boolean,
): Pick<FocusParts, 'pencil' | 'layers' | 'closeThreeD'> {
  if (facts.view === 'top') return { pencil, layers, closeThreeD: 'hidden' };
  const withSwitch = jobLayers === 'shown';
  return {
    pencil: 'hidden',
    layers: 'hidden',
    closeThreeD: withSwitch && !inLidar ? 'shown' : 'hidden',
  };
}

/** Which parts the studio shows for the job in hand. */
export function focusOf(facts: FocusFacts): FocusParts {
  const parts = partsOfJob(facts);
  // Roofs has nothing to open until a roof stands. A reader draws nothing, and opens Roofs.
  const roofs = facts.hasRoof ? parts.roofs : 'hidden';
  // 3D has nothing to show before a roof stands: the switch waits.
  const layers = facts.hasRoof ? parts.layers : 'hidden';
  // LiDAR opens on the 3D of the roofs: it waits for a roof too.
  const lidar = facts.hasRoof ? parts.lidar : 'hidden';
  const withSwitch = layers === 'shown';
  const inLidar = facts.lidar && facts.view !== 'top';
  // The street photo beside the design holds a phone's foot: the Sun tool waits with the others.
  const sun: FocusParts['sun'] =
    facts.hasRoof && sunToolShown(facts, withSwitch, inLidar) && !roadBesideAlone(facts)
      ? 'shown'
      : 'hidden';
  const slotted = {
    ...parts,
    roofs,
    ...threeDPartsOf(facts, parts.pencil, { layers, jobLayers: parts.layers }, inLidar),
    lidar,
    sun,
    // The street photo looks at the house before a roof stands: it goes by LiDAR's place, not its wait.
    road: roadToolShown(facts, parts.lidar) ? ('shown' as const) : ('hidden' as const),
    ...roadSunParts(facts),
    undo: facts.slots.undo ? parts.undo : ('hidden' as const),
    redo: facts.slots.redo ? parts.redo : ('hidden' as const),
  };
  const own = facts.canEdit ? slotted : { ...slotted, ...EDIT_PARTS, pencil: 'hidden' as const };
  const stepSwitcher = own.stepSwitcher === 'hidden' && facts.saveAsks ? 'mark' : own.stepSwitcher;
  const shown = { ...own, stepSwitcher, measure: measureToolOf(facts) };
  return measuringParts(stepParts(shown, facts), facts);
}
