/**
 * The room on a screen that marks are laid in: boxes in CSS pixels on a grid of cells, so
 * a box is tested only against its neighbours. The size marks on the steel (`marks-placed.ts`) and the
 * roof labels (`label-layout.ts`) lay theirs in it.
 */

/** A box on the screen, from its top-left corner, in CSS pixels. */
export interface ScreenBox {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

/** The gap a laid box keeps round it. */
const GAP = 4;
/** The grid that holds each laid box and each button, so a box is tested only against its neighbours. */
const CELL = 48;
/** Cells are numbered from this far out, so a box off the screen's top-left still has one. */
const CELL_OFF = 32_768;
const CELL_ROW = 65_536;

/** Whether two boxes overlap, with `pad` between them. */
export const boxesMeet = (a: ScreenBox, b: ScreenBox, pad = GAP): boolean =>
  a.x < b.x + b.w + pad && a.x + a.w + pad > b.x && a.y < b.y + b.h + pad && a.y + a.h + pad > b.y;

/** The room on a screen: what is laid in it, each with what it holds. */
export interface ScreenRoom<Item> {
  lay(box: ScreenBox, item: Item): void;
  /** Whether a box meets one laid, by `pad`; `exact` says, for a laid item whose box it meets, if it truly does. */
  meets(box: ScreenBox, pad: number, exact?: (item: Item) => boolean): boolean;
}

/** An empty room. */
export function screenRoomOf<Item>(): ScreenRoom<Item> {
  const cells = new Map<number, { box: ScreenBox; item: Item }[]>();
  const each = (box: ScreenBox, pad: number, visit: (cell: number) => boolean | undefined) => {
    for (
      let y = Math.floor((box.y - pad) / CELL);
      y <= Math.floor((box.y + box.h + pad) / CELL);
      y++
    ) {
      for (
        let x = Math.floor((box.x - pad) / CELL);
        x <= Math.floor((box.x + box.w + pad) / CELL);
        x++
      ) {
        if (visit((y + CELL_OFF) * CELL_ROW + x + CELL_OFF) === true) return true;
      }
    }
    return false;
  };
  return {
    lay(box, item) {
      each(box, GAP, (cell) => {
        const list = cells.get(cell);
        if (list === undefined) cells.set(cell, [{ box, item }]);
        else list.push({ box, item });
        return undefined;
      });
    },
    meets: (box, pad, exact) =>
      each(box, pad, (cell) =>
        (cells.get(cell) ?? []).some(
          (laid) => boxesMeet(box, laid.box, pad) && (exact?.(laid.item) ?? true),
        ),
      ),
  };
}
