'use client';
import type { SiteDataWire } from '@raylinea/contracts';
import type {
  DeviceHints,
  EmptyPlace,
  HeightGrid,
  HouseSun,
  PanelFault,
  PanelKind,
  PanelLayout,
  PanelRow,
  Roof,
  RoofDataRead,
  RoofWay,
  SiteLineUp,
  WalkAsk,
  WalkOffers,
} from '@raylinea/domain';
import {
  type BuildingScanFit,
  type EmptyAsk,
  emptyPlaceOf,
  type HouseSunAsk,
  houseSunOf,
  type OfferWork,
  type PanelCheck,
  type PanelDesign,
  type PlacedRowSun,
  panelLayoutOf,
  panelsCheckedOf,
  panelWaysOf,
  panelWorkOf,
  placedSunsOf,
  type RoofAsk,
  type RoofSunMap,
  roofDataReadsOf,
  roofSunMapsOf,
  roofsSunlightOf,
  type SteelAnswer,
  type SteelAsk,
  type StreetBox,
  type StreetSunlightBand,
  type SunBlockers,
  scanFitsOf,
  scanMeshOf,
  siteBlockersOf,
  siteGridsOf,
  steelAnswerOf,
  streetSunlightOf,
  type WiringAskOf,
  type WiringGround,
  type WiringWant,
  type WiringWants,
  walkOffersOf,
  wiringAnswerOf,
  wiringGroundOf,
  yearSunSamples,
} from '@raylinea/domain/studio-kernel';
import { createContext } from 'react';
import type { LidarMesh } from './lidar-view';
import type { GroundSpan } from './site-layer';
import type { SiteSunlightReader } from './use-site-sunlight';

/** What reads each roof on the site data: the web's Web Worker, or the kernel in place. */
export type SiteRoofReader = (input: {
  readonly areas: SiteDataWire['areas'];
  readonly buildings: SiteDataWire['buildings'];
  readonly roofs: readonly Pick<Roof, 'id' | 'corners'>[];
  readonly lineUp?: SiteLineUp;
}) => Promise<Record<string, RoofDataRead>>;

/** The kernel in place: for a host with no worker. */
export const readRoofsInPlace: SiteRoofReader = async (input) =>
  roofDataReadsOf(input.roofs, siteGridsOf(input.areas, input.buildings), input.lineUp);

type RoofShape = Pick<Roof, 'id' | 'corners'>;

/** Where the scan sees each drawn building: its shift, and its roofs' reads there. */
export type SiteFitReader = (input: {
  readonly areas: SiteDataWire['areas'];
  readonly buildings: SiteDataWire['buildings'];
  /** Each drawn building: its roofs on the ground, and every roof that moves with it. */
  readonly drawn: readonly {
    readonly ground: readonly RoofShape[];
    readonly members: readonly RoofShape[];
  }[];
  readonly lineUp: SiteLineUp;
}) => Promise<readonly BuildingScanFit[]>;

/** A piece of the picture the roofs were drawn on, as the page holds it. */
export interface DrawnOnPiece {
  readonly image: string;
  readonly west: number;
  readonly south: number;
  readonly east: number;
  readonly north: number;
}

/**
 * The studio's own line-up of the height map: the straight-down picture
 * matched to the picture the roofs were drawn on. It decodes pictures, which a host with no worker
 * cannot: there it answers `null`, and the map stays where the data laid it.
 */
export type SiteLineUpReader = (input: {
  readonly pieces: readonly DrawnOnPiece[];
  readonly straightDown: NonNullable<SiteDataWire['straightDown']>;
  /** How much the picture is stretched about the pin by the first true length. */
  readonly scale: number;
}) => Promise<SiteLineUp | null>;

/** LiDAR's scan as one mesh from the site's grids; `null` where it was not built. */
export type SiteScanReader = (
  layers: readonly { readonly grid: HeightGrid; readonly skip: GroundSpan | null }[],
) => Promise<LidarMesh | null>;

/**
 * Sunlight on the street (S2.6): a band of the street's rows on the one shade model,
 * the roofs' own ask with the street's box and the band. `drawn` numbers the drawn roofs the model
 * is built over, so a worker builds it once for every band; `null` where the ask was passed by.
 */
export type SiteStreetReader = (
  input: Parameters<SiteSunlightReader>[0] & {
    readonly box: StreetBox;
    readonly fromRow: number;
    readonly rows: number;
    /** The street's roof cells (`roofCellsOf`): only these are worked. */
    readonly cells: Uint8Array;
    readonly drawn: number;
  },
) => Promise<StreetSunlightBand | null>;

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
  suns(input: PanelRowsAsk): Promise<readonly PlacedRowSun[] | null>;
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

/** The steel, its walkways or the wiring could not be worked out: the screen says so, and a new ask tries again. */
export interface MakerFailed {
  readonly failed: true;
}
export const MAKER_FAILED: MakerFailed = { failed: true };

/**
 * The steel of the rows, off the page's thread: every bar and small part as typed
 * arrays handed over, never copied; the weight on each foot, the checker's marks and, when every row
 * is asked, the cut plan and the parts list. An ask of the rows in sight goes ahead of an ask of every
 * row that still waits. `null` where a newer ask of its scope passed it by; `MAKER_FAILED` where the
 * maker failed. It never rejects.
 */
export type SiteSteelReader = (input: SteelAsk) => Promise<SteelAnswer | MakerFailed | null>;

/**
 * The walkways worth offering on the design's roofs, with what each brings in reach,
 * off the page's thread: on a site of thousands of panels their lanes and reach take long. `null` where
 * a newer ask passed it by; `MAKER_FAILED` where its maths failed. It never rejects.
 */
export type SiteWalksReader = (input: WalkAsk) => Promise<WalkOffers | MakerFailed | null>;

/** An ask of the wiring's maths, on the ground its panels stand on. */
export interface WiringRead<Want extends WiringWant> extends Omit<PanelAsk, 'wish'> {
  readonly ask: WiringAskOf<Want>;
  /** A person pressed for it: only a newer press passes it by, never the card's own ask of its kind. */
  readonly pressed?: true;
}

/**
 * The wiring, off the page's thread: the offer, a new share over other inverters, the ways
 * of the cables, the sun on the walls. One ground is made ready once for all of a design's asks. `null`
 * where a newer ask of its kind, or one of another design, passed it by; `MAKER_FAILED` where its maths
 * failed. It never rejects.
 */
export type SiteWiringReader = <Want extends WiringWant>(
  want: Want,
  input: WiringRead<Want>,
) => Promise<WiringWants[Want]['answer'] | MakerFailed | null>;

/**
 * The site's readers: each drawn roof on the height map, the roofs' sunlight, the scan's fits,
 * the studio's own line-up, the scan's mesh, the panel maths, the steel, its walkways and the wiring.
 */
export interface SiteReaders {
  readonly roofs: SiteRoofReader;
  readonly sunlight: SiteSunlightReader;
  readonly fits: SiteFitReader;
  readonly lineUp: SiteLineUpReader;
  readonly scan: SiteScanReader;
  readonly street: SiteStreetReader;
  readonly panels: SitePanelsReader;
  readonly steel: SiteSteelReader;
  /**
   * The panel rows a person sees now, by id, the nearest first, at most `most` of them: on a big site
   * their steel is made before the rest. A host with no 3D has none to give.
   */
  readonly rowsInSight?: (most: number) => readonly string[];
  readonly walks: SiteWalksReader;
  readonly wiring: SiteWiringReader;
  /** The device the readers run on: a small one works Sunlight on the roofs alone (S2.6). */
  readonly device: DeviceHints;
}

/** The shade model the last street band was worked on: the next band of the same ask reuses it. */
let streetModel: { readonly drawn: number; readonly blockers: SunBlockers } | null = null;

/** The design the last panel ask made ready: the asks after it read it again. */
let panelWork: { readonly design: PanelDesign; readonly work: OfferWork } | null = null;

function panelWorkFor({ areas, buildings, design }: Omit<PanelAsk, 'wish'>): OfferWork {
  if (panelWork?.design !== design) {
    panelWork = { design, work: panelWorkOf(design, siteGridsOf(areas, buildings).areas) };
  }
  return panelWork.work;
}

/** The ground of the last wiring ask, with the panel work it was made from. */
let wiringGround: { readonly work: OfferWork; readonly ground: WiringGround } | null = null;

function wiringGroundFor(work: OfferWork): WiringGround {
  if (wiringGround?.work !== work) wiringGround = { work, ground: wiringGroundOf(work) };
  return wiringGround.ground;
}

/** The kernel in place, for a host with no worker. */
export const readSiteInPlace: SiteReaders = {
  roofs: readRoofsInPlace,
  sunlight: async (input) =>
    roofsSunlightOf(
      siteBlockersOf(siteGridsOf(input.areas, input.buildings).areas, input),
      input.roofs,
      input.place,
      input.year,
    ),
  fits: async (input) =>
    scanFitsOf({
      buildings: input.drawn,
      outlines: input.buildings.map((building) => building.outline),
      grids: siteGridsOf(input.areas, input.buildings),
      lineUp: input.lineUp,
    }),
  lineUp: async () => null,
  scan: async (layers) => scanMeshOf(layers),
  street: async (input) => {
    if (streetModel?.drawn !== input.drawn) {
      const blockers = siteBlockersOf(siteGridsOf(input.areas, input.buildings).areas, input);
      streetModel = { drawn: input.drawn, blockers };
    }
    const samples = yearSunSamples(input.place, input.year);
    return streetSunlightOf(
      streetModel.blockers,
      input.box,
      input.fromRow,
      input.rows,
      samples,
      input.cells,
    );
  },
  panels: {
    layout: async (input) => panelLayoutOf(panelWorkFor(input), input.kind, input.roofs),
    suns: async (input) => placedSunsOf(panelWorkFor(input), input.rows, input.kinds),
    houseSun: async (input) => ({ sun: houseSunOf(input.design, panelWorkFor(input), input) }),
    ways: async (input) => panelWaysOf(panelWorkFor(input), input.rows, input.kinds),
    why: async (input) => emptyPlaceOf(panelWorkFor(input), input),
    roofSuns: async (input) => roofSunMapsOf(panelWorkFor(input)),
    check: async (input) => panelsCheckedOf(input),
  },
  steel: async (input) => {
    try {
      return steelAnswerOf(input);
    } catch (error) {
      // The screen says the steel could not be made; the error's words and stack stay for whoever reads.
      console.error('The steel could not be made', error);
      return MAKER_FAILED;
    }
  },
  walks: async (input) => {
    try {
      return walkOffersOf(input);
    } catch (error) {
      console.error('The walkways could not be offered', error);
      return MAKER_FAILED;
    }
  },
  wiring: async (want, input) => {
    try {
      return wiringAnswerOf(wiringGroundFor(panelWorkFor(input)), want, input.ask);
    } catch (error) {
      console.error(`The wiring's ${want} could not be made`, error);
      return MAKER_FAILED;
    }
  },
  device: { cores: null, memoryGb: null },
};

export const SiteReaderContext = createContext<SiteReaders>(readSiteInPlace);

/** Where a host hands the studio its reader of roofs: the web, its Web Worker. */
export const SiteReaderProvider = SiteReaderContext.Provider;
