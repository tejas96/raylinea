import type {
  GroundPoint,
  History,
  RoofScene,
  SightAt,
  SteelMarketFacts,
  SteelStepEvent,
  SteelWalk,
  StudioDocument,
  WalkDraft,
  WalkSite,
} from '@raylinea/domain';
import { pointInside, walkNearestOn } from '@raylinea/domain';
import { floorUpAt } from '@raylinea/domain/studio-kernel';
import type { PanelsCommit } from './panels-commit';
import type { WalksLine } from './steel-walks-line';
import type { WalksSheet } from './steel-walks-view';

/**
 * What the walkways keep on the page: the sheet open, the ticks, a walkway being drawn,
 * the point in hand; and what their acts read of the studio. Nothing here is saved.
 */

/** A tap this near a walkway's edge picks it. */
export const PICK_M = 0.3;

export interface WalksPage {
  readonly sheet: WalksSheet | null;
  readonly unticked: ReadonlySet<string>;
  readonly raised: { readonly rails: boolean; readonly up: 'stairs' | 'ladder' | null };
  readonly draft: {
    readonly on: string;
    readonly points: readonly GroundPoint[];
    /** The last tap fell on another roof: it gave no point, and the foot says why. */
    readonly elsewhere: boolean;
  } | null;
  readonly all: boolean;
  /** The corner last pressed. */
  readonly at: number | null;
  /** The point of the walkway being shaped last pointed at, a corner pressed or a tap on it: a split cuts there. */
  readonly cut: GroundPoint | null;
  readonly pulling: { readonly index: number; readonly to: GroundPoint } | null;
  readonly splitting: boolean;
  readonly declined: boolean;
  /**
   * The lines × put away, by walkway and side (`railKey`), or by walkway where the market has no rule
   * (`ruleKey`): a side that comes to lack a rail later still shows.
   */
  readonly hidden: ReadonlySet<string>;
}

/**
 * The page as the design now lets it stand: a sheet of a walkway that is gone (an Undo took it back)
 * gives way to the list, so the foot is never left empty.
 */
export function pageStanding(page: WalksPage, walks: readonly SteelWalk[]): WalksPage {
  const { sheet } = page;
  if (sheet?.kind !== 'one' && sheet?.kind !== 'shape') return page;
  return walks.some((walk) => walk.id === sheet.walk)
    ? page
    : { ...page, sheet: { kind: 'offers' } };
}

export const WALKS_PAGE_START: WalksPage = {
  sheet: null,
  unticked: new Set(),
  raised: { rails: true, up: null },
  draft: null,
  all: false,
  at: null,
  cut: null,
  pulling: null,
  splitting: false,
  declined: false,
  hidden: new Set(),
};

export interface WalksMovesContext {
  readonly page: WalksPage;
  readonly set: (change: (page: WalksPage) => WalksPage) => void;
  /** The point in hand as the last pointer move left it: a let-go reads it, never a render behind. */
  readonly pulled: { current: WalksPage['pulling'] };
  readonly dispatch: (event: SteelStepEvent) => void;
  readonly commit: PanelsCommit;
  /** A quiet write into every state of the history: shown, saved for an editor, never an Undo step. */
  readonly keep: (make: (now: History<StudioDocument>) => History<StudioDocument>) => void;
  readonly document: StudioDocument | null;
  readonly scene: RoofScene;
  readonly facts: SteelMarketFacts;
  readonly site: WalkSite | null;
  /** The paths offered now, ticked or not. */
  readonly offered: readonly { readonly key: string; readonly draft: WalkDraft }[];
  /** A drawn walkway's first draft, from its points. */
  readonly drawnDraft: (on: string, points: readonly GroundPoint[]) => WalkDraft | null;
  /** Where a tap on a roof lands, snapped to the gaps and to the way its sheets run. */
  readonly snapped: (on: string, at: GroundPoint, before: GroundPoint | null) => GroundPoint;
  /** The walkways' foot is open (More, *Walkways*), not only the first offer. */
  readonly footOpen: boolean;
  readonly line: WalksLine | null;
  readonly editable: boolean;
}

/**
 * A quiet write: shown, saved for an editor, never an Undo step. It goes into every state of the
 * history, so an Undo or a Redo never lands on one without it.
 */
export const quietWriteOf =
  (
    latest: { readonly current: History<StudioDocument> | null },
    system: (next: History<StudioDocument>) => void,
  ): WalksMovesContext['keep'] =>
  (make) => {
    const at = latest.current;
    const next = at === null ? null : make(at);
    if (at !== null && next !== null && next !== at) system(next);
  };

/** Which roof a tap lands on, and where: the highest roof whose outline holds it. */
export function roofTapped(
  document: StudioDocument,
  scene: RoofScene,
  sight: SightAt,
): { readonly on: string; readonly at: GroundPoint } | null {
  const order = document.roofs
    .map((roof, index) => ({ roof, index, top: scene.levels[index]?.topM ?? 0 }))
    .sort((a, b) => b.top - a.top);
  for (const { roof, index, top } of order) {
    const rough = sight(top);
    if (rough === null) continue;
    const at = sight(floorUpAt(scene, index, rough)) ?? rough;
    if (pointInside(at, roof.corners)) return { on: roof.id, at };
  }
  return null;
}

/** The walkway a point lies on, if any. */
const walkAt = (walks: readonly SteelWalk[], on: string, at: GroundPoint): SteelWalk | undefined =>
  walks.find(
    (walk) => walk.on === on && walkNearestOn(walk.line, at).off <= walk.widthM.metres / 2 + PICK_M,
  );

/**
 * The walkway a tap lands on: one on its roof's floor where the tap meets the floor, a raised one where
 * the tap meets its own grating — from a slant, the floor under a raised walkway lies off to one side.
 */
export function walkTapped(
  document: StudioDocument,
  scene: RoofScene,
  sight: SightAt,
  walks: readonly SteelWalk[],
): SteelWalk | undefined {
  const hit = roofTapped(document, scene, sight);
  const onFloor = hit === null ? undefined : walkAt(walks, hit.on, hit.at);
  if (onFloor !== undefined) return onFloor;
  return walks.find((walk) => {
    const upM = walk.heightM?.metres;
    if (upM === undefined) return false;
    const index = document.roofs.findIndex((roof) => roof.id === walk.on);
    const rough = sight((scene.levels[index]?.topM ?? 0) + upM);
    if (rough === null) return false;
    const at = sight(floorUpAt(scene, index, rough) + upM) ?? rough;
    return walkNearestOn(walk.line, at).off <= walk.widthM.metres / 2 + PICK_M;
  });
}

/** Where a tap meets a walkway — on its own grating, or the floor it lies on — as the nearest point of its line. */
export function walkPointed(
  document: StudioDocument,
  scene: RoofScene,
  sight: SightAt,
  walk: SteelWalk,
): GroundPoint {
  const index = document.roofs.findIndex((roof) => roof.id === walk.on);
  const upM = walk.heightM?.metres ?? 0;
  const rough = sight((scene.levels[index]?.topM ?? 0) + upM);
  const at = rough === null ? null : (sight(floorUpAt(scene, index, rough) + upM) ?? rough);
  return walkNearestOn(walk.line, at ?? (walk.line[0] as GroundPoint)).at;
}
