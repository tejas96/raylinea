'use client';
import {
  type AddPanels,
  type GroundPoint,
  kindHeld,
  type ModelPoint,
  objectSpotAt,
  type PanelKind,
  type PanelLie,
  type PanelRow,
  type PanelsStepEvent,
  type PanelsStepState,
  panelsInRows,
  panelsOf,
  type RoofScene,
  type RowDraft,
  rowsAdded,
  type SightAt,
  type StudioDocument,
} from '@raylinea/domain';
import { type HandDesign, rowAddedNear, rowSurfaceOf } from '@raylinea/domain/studio-kernel';
import { useMemo } from 'react';
import { aKey } from '../client/creation-key';
import { useHeldNow } from './objects-hand-moves';
import { type PanelOffered, panelKindFrom, panelSized } from './panel-kind-of';
import type { AddMoves, AddView } from './panels-add-view';
import { roofAsksOf } from './panels-asks';
import type { PanelsCommit } from './panels-commit';
import { areaRing } from './panels-safety-near';
import { type LayoutRead, type LayoutWanted, layoutWanted } from './use-panel-layouts';

/**
 * Panels added by hand: one or a block goes where a tap asks, beside the rows that
 * stand; a drawn area shows the panels it holds in glass, and one yes places them.
 */

/** An area shorter than this on a side is a tap that slipped, in metres. */
const LEAST_M = 0.8;
const NO_DRAFTS: readonly RowDraft[] = [];

type AddFoot = { readonly kind: 'add' } & AddPanels;

const addOf = ({ foot }: PanelsStepState): AddFoot | null => (foot?.kind === 'add' ? foot : null);

export interface AddAsked {
  readonly kind: PanelKind | null;
  /** The drawn area as its roof is laid, then in plain rows; none with no area drawn. */
  readonly wanted: readonly LayoutWanted[];
}

const NONE_WANTED: readonly LayoutWanted[] = [];

/** The panel to add, and the layouts of the area drawn. */
export function useAddAsked(
  state: PanelsStepState,
  document: StudioDocument | null,
  own: PanelOffered | null,
): AddAsked {
  const add = addOf(state);
  const open = add !== null;
  const kind = useMemo(() => {
    if (!open || document === null || own === null || !panelSized(own)) return null;
    const fresh = panelKindFrom(own, own.key);
    return kindHeld(document, fresh) ?? fresh;
  }, [open, document, own]);
  const area = add?.area ?? null;
  const way = add?.way;
  return useMemo(() => {
    if (kind === null || area === null || document === null || way === undefined) {
      return { kind, wanted: NONE_WANTED };
    }
    const { on, corners } = area;
    const ask = roofAsksOf(document, {}).find((one) => one.on === on) ?? {
      ...{ on, hold: null, lie: 'house' as const },
    };
    const stays = panelsOf(document).rows.filter((row) => row.on === on);
    const laid = (lie: PanelLie) =>
      layoutWanted(kind, [{ ...ask, lie, way, within: corners, stays }]);
    // A strip too narrow for a pair of an East and west roof may hold a plain row.
    return { kind, wanted: ask.lie === 'house' ? [laid('house')] : [laid(ask.lie), laid('house')] };
  }, [kind, area, way, document]);
}

export function usePanelsAdd(input: {
  readonly state: PanelsStepState;
  readonly document: StudioDocument | null;
  readonly scene: RoofScene;
  readonly editable: boolean;
  readonly dispatch: (event: PanelsStepEvent) => void;
  readonly commit: PanelsCommit;
  readonly design: Omit<HandDesign, 'document'> | null;
  readonly asked: AddAsked;
  readonly layoutOf: (wanted: LayoutWanted) => LayoutRead;
}) {
  const { state, document, scene, editable, dispatch, commit, design, asked } = input;
  const add = addOf(state);
  const drawing = useHeldNow<{ on: string; from: GroundPoint; to: GroundPoint }>();
  const layouts = asked.wanted.map(input.layoutOf);
  const layout =
    layouts.find((one) => typeof one === 'string' || one.order.length > 0) ?? layouts[0] ?? null;
  const rows = layout === null || typeof layout === 'string' ? NO_DRAFTS : layout.rows;
  const fits = fitsOf(layout, layouts);
  const view = useMemo((): AddView | null => {
    if (add === null) return null;
    const { what, way, across, up, missed, area } = add;
    return { what, way, across, up, missed, areaWaits: area !== null, fits };
  }, [add, fits]);
  const held = drawing.shown;
  const area = useMemo((): readonly ModelPoint[] | null => {
    if (add === null || document === null) return null;
    const now = held === null ? add.area : areaOf(document, held);
    if (now === null) return null;
    const roof = document.roofs.findIndex(({ id }) => id === now.on);
    return now.corners.map((at) => {
      const { deck } = rowSurfaceOf(scene, roof, at);
      return { ...at, up: deck.a + deck.b * at.east + deck.c * at.north };
    });
  }, [add, document, scene, held]);

  const spotOf = (sight: SightAt) => {
    const spot = objectSpotAt(scene, sight);
    const on = spot?.roof == null ? undefined : document?.roofs[spot.roof];
    return spot === null || on === undefined ? null : { on: on.id, at: spot.at };
  };
  const choose = (to: Partial<AddPanels>) => dispatch({ type: 'add_choose', to });
  /** Rows of this panel in the design, one Undo step. */
  const place = (drafts: readonly RowDraft[]): boolean => {
    const { kind } = asked;
    if (kind === null || drafts.length === 0) return false;
    return commit((now) => {
      const named = kindHeld(now, kind) ?? { ...kind, id: aKey() };
      const placed = drafts.map(
        (row): PanelRow => ({ ...row, id: aKey(), kind: named.id, setBy: 'person' }),
      );
      return rowsAdded(now, placed, named);
    });
  };
  const moves: AddMoves = {
    openAdd: () => dispatch({ type: 'open_add', way: commonWay(document) }),
    chooseAdd: (what) => choose({ what }),
    addWay: (way) => choose({ way }),
    sizeBlock: (across, up) => choose({ across, up }),
    areaDown: (sight) => {
      const spot = add?.what === 'area' && editable ? spotOf(sight) : null;
      if (spot === null) return false;
      drawing.set({ on: spot.on, from: spot.at, to: spot.at });
      return true;
    },
    areaTo: (sight) => {
      const now = drawing.now.current;
      const spot = now === null ? null : spotOf(sight);
      // It stays on the roof it began on: off it, the area waits where it was.
      if (now !== null && spot !== null && spot.on === now.on) drawing.set({ ...now, to: spot.at });
    },
    areaUp: (keeps) => {
      const now = drawing.now.current;
      drawing.set(null);
      if (now === null || !keeps || document === null) return;
      const drawn = areaOf(document, now);
      const [a, b, c] = drawn.corners as readonly [GroundPoint, GroundPoint, GroundPoint];
      const side = (p: GroundPoint, q: GroundPoint) =>
        Math.hypot(p.east - q.east, p.north - q.north);
      if (Math.min(side(a, b), side(b, c)) >= LEAST_M) choose({ area: drawn });
    },
    dropArea: () => {
      if (add === null || add.area === null) return false;
      choose({ area: null });
      return true;
    },
    placeArea: () => {
      if (place(rows)) choose({ area: null });
    },
  };
  /** A tap puts one, or the block, in the free place nearest to it. */
  const tapped = (sight: SightAt): void => {
    const spot = spotOf(sight);
    const { kind } = asked;
    if (add === null || add.what === 'area' || !editable) return;
    if (spot === null || kind === null || design === null || document === null) return;
    const one = add.what === 'one';
    const draft = rowAddedNear(
      { ...design, document },
      {
        ...{ ...spot, kind, way: add.way },
        ...(one ? { across: 1, up: 1 } : { across: add.across, up: add.up }),
      },
    );
    choose({ missed: draft === null || !place([draft]) });
  };
  return { view, moves, tapped, area, rows, adding: add !== null };
}

/** What the drawn area holds, as its card says it: where no way of laying it holds any, shade may be why. */
function fitsOf(layout: LayoutRead | null, asked: readonly LayoutRead[]): AddView['fits'] {
  if (layout === null || layout === 'failed') return layout;
  if (layout === 'coming') return 'looking';
  if (layout.rows.length > 0) return panelsInRows(layout.rows);
  const isShade = (read: LayoutRead) =>
    typeof read !== 'string' && read.roofs.some(({ tight }) => tight?.why === 'shade');
  return asked.some(isShade) ? 'shade' : 0;
}

const areaOf = (
  document: StudioDocument,
  { on, from, to }: { readonly on: string; readonly from: GroundPoint; readonly to: GroundPoint },
) => ({
  on,
  corners: areaRing(
    document.roofs.find(({ id }) => id === on),
    from,
    to,
  ),
});

/** The way most rows of the design lie. */
function commonWay(document: StudioDocument | null): PanelRow['way'] {
  const rows = document === null ? [] : panelsOf(document).rows;
  const sideways = rows.filter(({ way }) => way === 'sideways').length;
  return sideways * 2 > rows.length ? 'sideways' : 'upright';
}
