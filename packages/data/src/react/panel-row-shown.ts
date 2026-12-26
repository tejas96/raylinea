import type { PanelRow, PanelSize, RowModel } from '@raylinea/domain';

/** One row of panels as the scene draws it. */

/** How a panel looks: placed, or still glass, offered and not yet placed. */
export type PanelLook = 'real' | 'offer';

export interface PanelRowShown {
  /** The row's id; a row still offered is named by its place in the layout. */
  readonly id: string;
  /** Its panel model, by id. */
  readonly kind: string;
  readonly look: PanelLook;
  readonly way: PanelRow['way'];
  readonly hold: PanelRow['hold'];
  readonly size: PanelSize;
  /** Between its panels. */
  readonly gapM: number;
  readonly model: RowModel;
  /** The places of its panels that no longer fit. */
  readonly cut: ReadonlySet<number>;
  /** The places of its panels that go with those: both sides of a tent stand on one frame. */
  readonly mates: ReadonlySet<number>;
  /** The places of its panels nobody can reach, while the way is shown. */
  readonly shut: ReadonlySet<number>;
  /** The places of its panels the way's button takes out, so the rest can be reached. */
  readonly goes: ReadonlySet<number>;
}
