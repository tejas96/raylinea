import type { ObjectKind, PanelFaultWhy, RoofName, StoodThing } from '@raylinea/domain';

/** The question over the panels that no longer fit, as the screen draws it. */
export interface PanelCutView {
  readonly count: number;
  readonly why: PanelFaultWhy;
  /** The one thing that stands in their place. */
  readonly thing: { readonly id: string; readonly kind: ObjectKind } | null;
  /** The inverter or the battery that stands in their place. */
  readonly stood: StoodThing | null;
  /** The roof they stand on, with its name where the design has others; `null` where they stand on more than one. */
  readonly roof: { readonly id: string; readonly name: RoofName | null } | null;
  readonly mixed: boolean;
  /** How many panels *Take out* takes, and how many of them go only for their other side: a tent goes whole. */
  readonly takes: number;
  readonly mates: number;
  /** How many of them have a free place on these roofs; or that it is worked out still, or could not be. */
  readonly elsewhere: number | 'coming' | 'failed';
  /** The rows can stand over the thing in their place. */
  readonly raises: boolean;
}
