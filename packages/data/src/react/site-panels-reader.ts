import type { SiteDataWire } from '@raylinea/contracts';
import type {
  EmptyPlace,
  HouseSun,
  PanelAt,
  PanelFault,
  PanelKind,
  PanelLayout,
  PanelRow,
  RoofWay,
} from '@raylinea/domain';
import type {
  EmptyAsk,
  HouseSunAsk,
  PanelCheck,
  PanelDesign,
  PlacedRowSun,
  RoofAsk,
  RoofSunMap,
} from '@raylinea/domain/studio-kernel';

/** What an ask of the panel maths reads of the site and the design. */
export interface PanelAsk {
  readonly areas: SiteDataWire['areas'];
  readonly buildings: SiteDataWire['buildings'];
  readonly design: PanelDesign;
  /** The asks of one wish share a number: a newer wish passes by what still waits of an older one. */
  readonly wish: number;
}

/** An ask about rows as they stand. */
export type PanelRowsAsk = PanelAsk & {
  readonly rows: readonly PanelRow[];
  readonly kinds: readonly PanelKind[];
};

/**
 * The panel maths, off the page's thread: one layout of the roofs asked for, or the sun of rows
 * as they stand, the way between them, and which of them no longer fit. A design is made ready once
 * and kept for the asks after it. `null` where the ask was passed by a newer one, or its maths failed.
 */
export interface SitePanelsReader {
  layout(
    input: PanelAsk & { readonly kind: PanelKind; readonly roofs: readonly RoofAsk[] },
  ): Promise<PanelLayout | null>;
  suns(
    input: PanelRowsAsk & {
      /** The panels that one current goes through, string by string. */
      readonly strings: readonly (readonly PanelAt[])[];
    },
  ): Promise<readonly PlacedRowSun[] | null>;
  /** What a customer reads of the sun on these rows; its `sun` is `null` at a place that has a day with next to no sun. */
  houseSun(
    input: PanelRowsAsk & Pick<HouseSunAsk, 'timeZone'>,
  ): Promise<{ readonly sun: HouseSun | null } | null>;
  /** The way a person walks on each flat roof with these rows on it. */
  ways(input: PanelRowsAsk): Promise<readonly RoofWay[] | null>;
  /** Why one place of a roof is empty, with these rows on it; `null` off the roofs. */
  why(input: PanelAsk & EmptyAsk): Promise<EmptyPlace | null>;
  /** The sun every place of each roof keeps, before any panel stands on it. */
  roofSuns(input: PanelAsk): Promise<readonly RoofSunMap[] | null>;
  /** The placed panels that no longer fit: asked in every step, so it waits behind no layout. */
  check(input: PanelCheck): Promise<readonly PanelFault[] | null>;
}
