import {
  lidarHoldsStrip,
  picksPart,
  type RoadView,
  type RoofStepState,
  type StudioView,
} from '@raylinea/domain';
import type { LidarScreen } from './lidar-view';
import type { LineUpScreen } from './line-up-view';
import type { OwnPictureView } from './own-picture-screen-view';
import type { RoofsPanelView } from './roofs-panel-view';
import type { SunBarState } from './use-sun-bar';

/**
 * What can be open over the studio, top first: the one order the way back (the phone's back, Esc)
 * closes in and the foot is held in. Match a corner, then the line-up sheet; the
 * material picker, Roofs; the pictures; a Your picture card or a
 * file being read; Measure; the Panels step's part at the foot; a roof's sheet; the strip's calendar, the sun chart,
 * then the time strip; LiDAR; the road view; placing the stairs; the job in hand; a picked corner,
 * line or stairs; a picked roof. The road view's own line-up sheet stands over everything, as the picture's does;
 * and the street photo big is its own screen over the studio's, so it goes back first.
 */
export const STUDIO_ON_TOP = [
  'roadlineup',
  'roadbig',
  'match',
  'lineup',
  'picker',
  'roofs',
  'pictures',
  'own',
  'measure',
  'panels',
  'sheet',
  'rows',
  'calendar',
  'chart',
  'sun',
  'lidar',
  'road',
  'stairs',
  'job',
  'corner',
  'roof',
] as const;
export type StudioOnTop = (typeof STUDIO_ON_TOP)[number];

/**
 * Over the street photo big, the time strip opened on it stands on top of the
 * photo: Back closes the calendar, the chart and the strip before the big view. Only the line-up
 * sheet stands over it, and the strip closes when that opens.
 */
const STRIP: readonly StudioOnTop[] = ['calendar', 'chart', 'sun'];
const STRIP_OVER_ROAD: readonly StudioOnTop[] = [
  'roadlineup',
  ...STRIP,
  ...STUDIO_ON_TOP.filter((part) => part !== 'roadlineup' && !STRIP.includes(part)),
];

/** What is open now, as the list reads it. */
export interface StudioOpenFacts {
  /** The line-up sheet, and Match a corner on it (the top view only). */
  readonly lineUp: 'closed' | 'sheet' | 'match';
  /** LiDAR. */
  readonly lidar: 'off' | 'on';
  /** LiDAR's two rows, open at a phone's foot (they hold it); a wide screen's never fold. */
  readonly rows: boolean;
  readonly panel: 'none' | 'roofs' | 'picker';
  readonly picturesOpen: boolean;
  /** A roof's sheet. */
  readonly sheetOpen: boolean;
  /** The time strip, and its chart above it. */
  readonly sun: 'closed' | 'bar' | 'chart';
  /** LiDAR holds the strip open (`lidarHoldsStrip`): it goes with LiDAR, never alone. */
  readonly sunHeld: boolean;
  /** The calendar is open over the strip, for a date of the person's own. */
  readonly sunCalendar: boolean;
  readonly stairsPlacing: boolean;
  /** A Your picture card (North, the plan's, its unit), or a file being read. */
  readonly ownPicture: 'none' | 'card' | 'reading';
  /** The road view (the top view and the 3D view): beside the design, big, or big with its line-up sheet. */
  readonly road: 'closed' | 'open' | 'big' | 'lining';
  readonly step: RoofStepState;
  /** Measure runs: its pill holds the foot, and the way back closes it before what lies under. */
  readonly measuring: boolean;
  /** The Panels step's card, picker or another part of it stands open at the foot. */
  readonly panelsOpen: boolean;
}

/** The studio's state the list reads: the screen's own, or its hook's while it is being made. */
export interface StudioOpenParts {
  readonly view: StudioView;
  readonly lineUp: Pick<LineUpScreen, 'sheet'>;
  readonly lidar: Pick<LidarScreen, 'view'>;
  readonly panel: RoofsPanelView['panel'];
  readonly picturesOpen: boolean;
  readonly sheetOpen: boolean;
  readonly sunBar: SunBarState;
  readonly stairsPlacing: boolean;
  readonly own: Pick<OwnPictureView, 'cardOpen' | 'job'>;
  readonly road: { readonly view: RoadView };
  readonly roofStep: RoofStepState;
  readonly measuring: boolean;
  readonly panelsOpen: boolean;
}

/**
 * What is open, from the studio's state. The line-up sheet lives in the top view; LiDAR in 3D,
 * where a roof's sheet is the studio's own.
 */
export function studioOpenOf(parts: StudioOpenParts): StudioOpenFacts {
  const top = parts.view === 'top';
  const { sheet } = parts.lineUp;
  const { view } = parts.lidar;
  const lidarOn = view.on && !top;
  return {
    lineUp: !top || !sheet.open ? 'closed' : sheet.match === null ? 'sheet' : 'match',
    lidar: lidarOn ? 'on' : 'off',
    rows: lidarOn && view.rows,
    panel: parts.panel.open,
    picturesOpen: parts.picturesOpen,
    sheetOpen: parts.sheetOpen,
    sun: parts.sunBar.view === null ? 'closed' : parts.sunBar.chart ? 'chart' : 'bar',
    sunHeld: lidarOn && lidarHoldsStrip(view),
    sunCalendar: parts.sunBar.calendar,
    stairsPlacing: parts.stairsPlacing,
    ownPicture: parts.own.job.kind === 'reading' ? 'reading' : parts.own.cardOpen ? 'card' : 'none',
    road: roadOpenOf(parts.road.view),
    step: parts.roofStep,
    measuring: parts.measuring,
    panelsOpen: parts.panelsOpen,
  };
}

/** The road view as the list reads it; it closes itself in a view it does not live in (`roadViewHasPlace`). */
function roadOpenOf(view: RoadView): StudioOpenFacts['road'] {
  if (view.open === 'closed') return 'closed';
  if (view.lining) return 'lining';
  return view.open === 'big' ? 'big' : 'open';
}

/** Everything open now, top first; empty with nothing open. */
export function studioOnTop(facts: StudioOpenFacts): readonly StudioOnTop[] {
  const { step } = facts;
  const open: Readonly<Record<StudioOnTop, boolean>> = {
    roadlineup: facts.road === 'lining',
    roadbig: facts.road === 'big' || facts.road === 'lining',
    match: facts.lineUp === 'match',
    lineup: facts.lineUp !== 'closed',
    picker: facts.panel === 'picker',
    roofs: facts.panel === 'roofs',
    pictures: facts.picturesOpen,
    own: facts.ownPicture !== 'none',
    measure: facts.measuring,
    panels: facts.panelsOpen,
    sheet: facts.sheetOpen,
    rows: facts.rows,
    calendar: facts.sunCalendar && facts.sun !== 'closed',
    chart: facts.sun === 'chart',
    sun: facts.sun !== 'closed',
    lidar: facts.lidar !== 'off',
    road: facts.road !== 'closed',
    stairs: facts.stairsPlacing,
    job: step.kind !== 'idle',
    corner: step.kind === 'idle' && picksPart(step),
    roof: step.kind === 'idle' && step.roof !== null,
  };
  const order = facts.road === 'big' ? STRIP_OVER_ROAD : STUDIO_ON_TOP;
  return order.filter((part) => open[part]);
}

/** The parts that hold the foot, where the camera's room ends. */
export type FootHolder =
  | 'roadlineup'
  | 'lineup'
  | 'picker'
  | 'roofs'
  | 'measure'
  | 'panels'
  | 'sheet'
  | 'rows'
  | 'sun'
  | 'lidar'
  | 'bar';

const HOLDS_FOOT: ReadonlySet<StudioOnTop> = new Set([
  'roadlineup',
  'lineup',
  'picker',
  'roofs',
  'measure',
  'panels',
  'sheet',
  'rows',
  'sun',
]);

/**
 * Which part holds the foot: the highest open part that holds one, in the list's order; else
 * LiDAR's foot, else the bar.
 */
export function footHolderOf(facts: StudioOpenFacts): FootHolder {
  // Match a corner gives the sheet's foot to the bar's note.
  const open = studioOnTop(facts).filter((part) => part !== 'lineup' || facts.lineUp === 'sheet');
  const holder = open.find((part) => HOLDS_FOOT.has(part));
  if (holder !== undefined) return holder as FootHolder;
  return facts.lidar === 'off' ? 'bar' : 'lidar';
}
