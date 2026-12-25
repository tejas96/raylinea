'use client';
import {
  type MaterialPick,
  materialPickerOf,
  ROOFS_PANEL_START,
  type RoofBar,
  type RoofFacts,
  type RoofHeightShown,
  type RoofSheetView,
  type RoofStepEvent,
  type RoofsPanel,
  type RoofsPanelEvent,
  roofsPanelAfter,
  type StudioDocument,
} from '@raylinea/domain';
import { useState } from 'react';
import type { RoofsPanelMoves, RoofsPanelView } from './roofs-panel-view';

/**
 * The pencil, Roofs and the material picker: what is open is domain's small
 * state machine; this holds it and joins it to the roof step and the roof's sheet. The pencil only
 * draws; Roofs has its own button.
 */
export function useRoofsPanel({
  document,
  facts,
  drawing,
  sheet,
  bar,
  heights,
  act,
  draw,
  stopDrawing,
  openSheet,
  closeSheet,
  copyRoof,
  deleteRoof,
}: {
  document: StudioDocument | null;
  facts: RoofFacts;
  drawing: boolean;
  /** The roof's sheet that is open; `null` with none. */
  sheet: RoofSheetView | null;
  /** The roof step's bar, which knows the roof picked on the model. */
  bar: RoofBar | null;
  /** Each roof's height as it stands, in the design's order (the roof step's view). */
  heights: readonly RoofHeightShown[];
  act: (event: RoofStepEvent) => void;
  draw: () => void;
  stopDrawing: () => void;
  openSheet: (roof: number) => void;
  /** The open sheet closes, its height kept; `false` when the height is refused and it stays. */
  closeSheet: () => boolean;
  copyRoof: (roof: number) => void;
  deleteRoof: (roof: number) => void;
}): { view: RoofsPanelView; moves: RoofsPanelMoves } {
  const [panel, setPanel] = useState<RoofsPanel>(ROOFS_PANEL_START);
  const [fromRoofs, setFromRoofs] = useState(false);
  const sheetRoof = sheet?.roof ?? null;
  const picked = bar?.kind === 'roofs' ? bar.picked : null;
  const send = (event: RoofsPanelEvent) => setPanel((state) => roofsPanelAfter(state, event));
  const pencil = drawing ? 'stop' : 'draw';

  /** A type picked or confirmed on the picker's roof: one change, and the picker closes. */
  const setMaterial = (pick?: MaterialPick) => {
    if (panel.open !== 'picker') return;
    act(
      pick === undefined
        ? { kind: 'material', roof: panel.roof }
        : { kind: 'material', roof: panel.roof, pick },
    );
    send({ kind: 'picked' });
  };

  return {
    view: {
      pencil,
      panel,
      litRow: panel.open === 'roofs' ? (panel.lit ?? sheetRoof ?? picked) : null,
      materialPicker: document === null ? null : materialPickerOf(document, panel, facts),
      sheetFromRoofs: fromRoofs && sheetRoof !== null,
    },
    moves: {
      tapPencil: () => {
        if (drawing) {
          stopDrawing();
          return;
        }
        send({ kind: 'close_all' });
        draw();
      },
      tapRoofs: () => send({ kind: 'roofs' }),
      closePanel: () => send({ kind: 'close' }),
      // A row picks its roof, as a tap on the model does: only that roof shows its handles, and
      // Back to the list comes back to its row lit with the roof still picked.
      pickRow: (roof) => {
        send({ kind: 'close_all' });
        setFromRoofs(true);
        const height = heights[roof];
        if (height !== undefined) act({ kind: 'pick_roof', roof, metres: height.metres });
        openSheet(roof);
      },
      backToRoofs: () => {
        const roof = sheetRoof;
        if (!closeSheet()) return;
        setFromRoofs(false);
        setPanel({ open: 'roofs', lit: roof });
      },
      openMaterial: (roof) => send({ kind: 'material', roof }),
      pickerMode: (mode) => send({ kind: 'mode', mode }),
      typeOther: (draft) => send({ kind: 'other', draft }),
      pickMaterial: (pick) => setMaterial(pick),
      confirmMaterial: () => setMaterial(),
      copyRow: (roof) => {
        send({ kind: 'close_all' });
        copyRoof(roof);
      },
      deleteRow: (roof) => {
        // The line at the foot names all that went, with its Undo beside it.
        send({ kind: 'close_all' });
        deleteRoof(roof);
      },
    },
  };
}
