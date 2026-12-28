import type { Coordinate } from '../format/areas';
import { MONTHS_PER_YEAR } from '../format/month';
import type { PanelMarketFacts } from '../format/panel-facts';
import type { StudioDocument } from './document';
import { objectShadeOf } from './objects-shade';
import { emptySiteBlockers } from './panel-empty-site';
import { planeShareOf, type SunYield } from './panel-energy';
import { panelFaultsOf } from './panel-faults';
import type { PanelLayout } from './panel-layout';
import { panelOfferOf } from './panel-offers';
import type { RoofAsk } from './panel-offers-ask';
import { type OfferWork, offerWorkOf } from './panel-offers-work';
import { cellPlace } from './panel-rows';
import type { Settling } from './panel-settle';
import { type RowStanding, type RowSun, rowSunsOf, sunWithRows } from './panel-sun';
import { standingOf } from './panel-work-room';
import type { PanelKind, PanelRow } from './panels';
import type { PanelFault } from './panels-cut';
import { roofShiftOn } from './picture-places';
import type { RoofFacts } from './roof-levels';
import type { RoofScene } from './roof-scene';
import { roofSceneOf } from './roof-scene-build';
import { roofsWorked } from './roof-worked';
import type { HeightGrid, SiteLineUp } from './site-data';
import type { RoofCut } from './site-map-cut';
import type { Skyline } from './site-skyline';
import { siteBlockersOf } from './site-sun-blockers';
import { heldInStrings } from './string-sun';
import { type PanelAt, panelKey } from './wiring-runs';

/**
 * The Panels step's asks of its maths, answered off the page's thread: a design made
 * ready once, then each layout of it, and the sun of the panels already placed. Answers are plain
 * values, so they cross to the page as they are.
 */

/** The drawn roofs at their true places, as the shade model reads them (`siteBlockersOf`). */
export interface DrawnForShade {
  readonly roofs: readonly {
    readonly id: string;
    readonly corners: StudioDocument['roofs'][number]['corners'];
  }[];
  readonly scene: Pick<RoofScene, 'prisms' | 'faces' | 'levels'>;
  readonly lineUp: SiteLineUp;
  readonly cuts?: readonly RoofCut[];
}

/** A design as the panel maths reads it; the same object while nothing in it changes. */
export interface PanelDesign {
  readonly document: StudioDocument;
  readonly facts: RoofFacts;
  readonly panel: PanelMarketFacts;
  readonly place: Coordinate;
  readonly year: number;
  /** How a plane's tilt and direction change its year; both `null` until the source has answered. */
  readonly sun: Pick<SunYield, 'best' | 'planes'>;
  /** The roofs on the scan; `null` at a site with no height map. */
  readonly drawn: DrawnForShade | null;
  readonly far: Skyline | null;
  readonly skyShare: number | undefined;
}

/** A scan's grids, as `siteGridsOf` reads them. */
type ScanAreas = readonly { readonly grid: HeightGrid; readonly surround: HeightGrid }[];

/** A design made ready: its rooms, its shade model and the year's sun, worked out once. */
export function panelWorkOf(design: PanelDesign, areas: ScanAreas | null): OfferWork {
  const { document, facts, place, drawn, far, skyShare } = design;
  const worked = roofsWorked(document, facts, place.latitude);
  const scene = roofSceneOf(document, facts, worked);
  const scanned = drawn !== null && areas !== null && areas.length > 0;
  const things = scanned ? null : objectShadeOf(document, scene);
  const blockers = scanned
    ? siteBlockersOf(areas, { ...drawn, far, skyShare })
    : emptySiteBlockers({
        roofs: document.roofs,
        scene: { prisms: [...scene.prisms, ...(things?.prisms ?? [])], faces: scene.faces },
        far,
        skyShare,
      });
  const still: RowStanding['step'] = { by: { east: 0, north: 0 }, liftM: 0 };
  const steps = document.roofs.map((roof, index): RowStanding['step'] => {
    if (!scanned) return still;
    const own = scene.levels[index]?.topM ?? 0;
    return {
      by: roofShiftOn(document, roof, 'straight_down'),
      liftM: (drawn.scene.levels[index]?.topM ?? own) - own,
    };
  });
  return offerWorkOf({
    ...{ document, facts, panel: design.panel, scene, worked, place, year: design.year, blockers },
    stepOf: (roof) => steps[roof] ?? still,
    planeShare: planeShareOf(design.sun),
  });
}

/** One layout of the roofs asked for. */
export function panelLayoutOf(
  work: OfferWork,
  kind: PanelKind,
  asks: readonly RoofAsk[],
): PanelLayout {
  const kinds = [...(work.input.document.panels?.kinds ?? []), kind];
  const beside = asks
    .flatMap((ask) => ask.stays ?? [])
    .flatMap((row) => standingOf(work, row, kinds) ?? []);
  const { rows, order, worthAfter, leastSun, roofs } = panelOfferOf(work, kind, asks, beside);
  const stays = beside.map(({ row, lay, ground }): Settling => ({ row, lay, ground }));
  return {
    rows: rows.map(({ row }) => row),
    grounds: rows.map(({ standing }) => standing.ground),
    ...{ order, worthAfter, leastSun, roofs },
    ...(stays.length === 0 ? {} : { stays }),
  };
}

/** The sun of one placed row: each panel's share, by its place in the row; 0 where it has none. */
export interface PlacedRowSun {
  readonly row: string;
  /** Its own shade alone, walls, things and other rows together, 0 to 1. */
  readonly shares: Float32Array;
  /** What each panel makes of one in full sun on the best plane: its shade and its tilt together. */
  readonly worths: Float32Array;
  /** Its equal part of what its string loses by having one current, in the same measure; 0 for a panel that shares none. */
  readonly held: Float32Array;
  /** Its panels' worths in each month's own sun, added up, January first. */
  readonly months: Float32Array;
}

/** The placed rows as they stand, those of a roof that is gone or holds none left out. */
export const rowsPlaced = (
  work: OfferWork,
  rows: readonly PanelRow[],
  kinds: readonly PanelKind[],
): readonly { readonly id: string; readonly on: RowStanding }[] =>
  rows.flatMap((row) => {
    const on = standingOf(work, row, kinds);
    return on === null ? [] : [{ id: row.id, on }];
  });

/** The sun of rows as they stand, each shaded by the others. */
export const sunsOfPlaced = (
  work: OfferWork,
  standing: ReturnType<typeof rowsPlaced>,
  lightOf?: Parameters<typeof rowSunsOf>[5],
): readonly RowSun[] =>
  rowSunsOf(
    standing.map(({ on }) => on),
    work.input.blockers,
    work.samples,
    work.planeShare,
    [],
    lightOf,
  );

/** The sun of every placed row; `strings`: the panels that one current goes through, string by string. */
export function placedSunsOf(
  work: OfferWork,
  rows: readonly PanelRow[],
  kinds: readonly PanelKind[],
  strings: readonly (readonly PanelAt[])[] = [],
): readonly PlacedRowSun[] {
  const standing = rowsPlaced(work, rows, kinds);
  const lights = new Map(
    strings.flat().map((panel) => [panelKey(panel), new Float32Array(work.samples.length)]),
  );
  const lightOf = (panel: PanelAt) => lights.get(panelKey(panel));
  const suns = sunsOfPlaced(
    work,
    standing,
    (row, cell) => lightOf({ row: standing[row]?.id ?? '', cell }) ?? null,
  );
  const heldBy = heldInStrings(strings, lightOf);
  return standing.map(({ id, on }, i): PlacedRowSun => {
    const cells = on.lay.across * on.lay.tiers * on.lay.sides.length;
    const shares = new Float32Array(cells);
    const worths = new Float32Array(cells);
    const held = new Float32Array(cells);
    const months = new Float32Array(MONTHS_PER_YEAR);
    for (const panel of suns[i]?.panels ?? []) {
      const plane = suns[i]?.planeShares[cellPlace(on.lay, panel.cell).side] ?? 1;
      const share = sunWithRows(panel);
      shares[panel.cell] = share;
      worths[panel.cell] = share * plane;
      held[panel.cell] = heldBy.get(panelKey({ row: id, cell: panel.cell })) ?? 0;
      panel.months.forEach((kept, month) => {
        months[month] = (months[month] ?? 0) + kept * plane;
      });
    }
    return { row: id, shares, worths, held, months };
  });
}

/** A design to check its placed panels on: it needs no map and no sun. */
export interface PanelCheck {
  readonly document: StudioDocument;
  readonly facts: RoofFacts;
  readonly panel: PanelMarketFacts;
  /** The site's latitude: which way a slope that faces nowhere yet looks. */
  readonly latitude: number;
}

/** Every placed panel that no longer fits its roof, or stands on something. */
export function panelsCheckedOf({ document, facts, panel, latitude }: PanelCheck): PanelFault[] {
  const scene = roofSceneOf(document, facts, roofsWorked(document, facts, latitude));
  return panelFaultsOf({ document, facts, panel, scene });
}
