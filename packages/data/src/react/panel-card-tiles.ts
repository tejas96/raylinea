import {
  type CompassWay,
  compassOf,
  kwhShown,
  PANEL_LIES,
  type PanelKind,
  type PanelLayout,
  type PanelLie,
  type RoofName,
  type RoofOffer,
  type RoofOfferSide,
  type RoofScene,
  type RowDraft,
  type RowGround,
  roofNameOf,
  rowsOffered,
  type StudioDocument,
} from '@raylinea/domain';
import { quadsOf } from './panel-card-plan';
import type { LiePicture, Quad, SideTile } from './panel-card-view';
import type { LayoutRead } from './use-panel-layouts';

/** The card's choices as pictures: a flat roof's four layouts, a sloped roof's sides. */

/** A layout's rows with the surface each stands on: a row cut short keeps its own row's. */
export function groundsOf(layout: PanelLayout): (row: RowDraft) => RowGround {
  const bySide = new Map<RowDraft, RowGround>();
  layout.rows.forEach((row, i) => {
    const ground = layout.grounds[i];
    if (ground !== undefined) bySide.set(row, ground);
  });
  const byTurn = new Map(
    layout.rows.map((row, i) => [`${row.on}:${row.turnDeg}:${row.low.metres}`, layout.grounds[i]]),
  );
  return (row) =>
    bySide.get(row) ??
    byTurn.get(`${row.on}:${row.turnDeg}:${row.low.metres}`) ??
    (layout.grounds[0] as RowGround);
}

/** A year's energy of a layout's first panels, as it is shown; `null` where it is not known. */
export const energyOf = (
  layout: PanelLayout,
  count: number,
  kwhPerPanel: number | null,
): number | null =>
  kwhPerPanel === null ? null : kwhShown((layout.worthAfter[count] ?? 0) * kwhPerPanel);

/** The four ways a flat roof's rows may lie, each with as many panels as the card shows. */
export function picturesOf(input: {
  readonly lies: readonly { readonly lie: PanelLie; readonly layout: LayoutRead }[];
  readonly picked: PanelLie;
  /** How many panels the card would show on a layout: what a tap on its picture gives. */
  readonly countOn: (layout: PanelLayout) => number;
  readonly kind: PanelKind;
  readonly kwhPerPanel: number | null;
}): readonly LiePicture[] {
  const { lies, picked, countOn, kind, kwhPerPanel } = input;
  const worth = lies.map(({ layout }) =>
    typeof layout === 'string' ? null : (layout.worthAfter[countOn(layout)] ?? 0),
  );
  const bestLie = mostEnergyOf(
    lies.map(({ lie }, i) => ({ lie, worth: worth[i] ?? null })),
    kwhPerPanel,
  );
  return lies.map(({ lie, layout }): LiePicture => {
    const best = lie === bestLie;
    if (typeof layout === 'string') return { lie, picked: lie === picked, laid: null, best };
    const fits = layout.order.length;
    const shown = countOn(layout);
    return {
      lie,
      picked: lie === picked,
      best,
      laid: {
        count: shown,
        fits,
        kwh: energyOf(layout, shown, kwhPerPanel),
        panels: quadsOf(rowsOffered(layout, shown, kind.spec), groundsOf(layout), kind.spec),
      },
    };
  });
}
/** With no energy known for the place, two layouts this near in sun count as the same. */
const SAME_WORTH = 0.1;

/**
 * The layout that makes the most energy, said once every picture has its own and only where they
 * differ. They are compared as they are printed: where two print the same number, the one offered
 * first keeps the badge, for a badge between equal numbers only confuses.
 */
function mostEnergyOf(
  lies: readonly { readonly lie: PanelLie; readonly worth: number | null }[],
  kwhPerPanel: number | null,
): PanelLie | null {
  const printed = new Map<PanelLie, number>();
  for (const { lie, worth } of lies) {
    if (worth === null) return null;
    const shown =
      kwhPerPanel === null ? Math.round(worth / SAME_WORTH) : kwhShown(worth * kwhPerPanel);
    printed.set(lie, shown);
  }
  const most = Math.max(...printed.values());
  if ([...printed.values()].every((each) => each === most)) return null;
  return PANEL_LIES.find((lie) => printed.get(lie) === most) ?? null;
}

/** A top that slopes less than this looks no way at all. */
const LEVEL_DEG = 5;

const wayOf = (side: RoofOfferSide): CompassWay | null =>
  side.slopeDeg < LEVEL_DEG ? null : compassOf(side.facingDeg);

/** A side's tile, by its roof and the way it looks. */
export const sideKey = (roof: string, side: RoofOfferSide): string =>
  `${roof}:${wayOf(side) ?? 'top'}`;

interface SideGroup {
  readonly offer: RoofOffer;
  readonly name: RoofName | null;
  readonly way: CompassWay | null;
  readonly sides: readonly RoofOfferSide[];
}

/** The sides of each roof gathered by the way they look; one that holds no panel is left out. */
function groupsOf(offers: readonly RoofOffer[], document: StudioDocument): readonly SideGroup[] {
  return offers.flatMap((offer) => {
    const index = document.roofs.findIndex((roof) => roof.id === offer.on);
    const name = offers.length > 1 ? roofNameOf(document, index) : null;
    const byWay = new Map<CompassWay | null, RoofOfferSide[]>();
    for (const side of offer.sides) {
      if (side.fits === 0) continue;
      byWay.set(wayOf(side), [...(byWay.get(wayOf(side)) ?? []), side]);
    }
    return [...byWay].map(([way, sides]) => ({ offer, name, way, sides }));
  });
}

/** A group's sun: each side's share by how many panels it holds. */
const sunOf = (sides: readonly RoofOfferSide[]): number => {
  const fits = sides.reduce((sum, side) => sum + side.fits, 0);
  return sides.reduce((sum, side) => sum + side.share * side.fits, 0) / Math.max(fits, 1);
};

const PERCENT = 100;

/** The sloped roofs' sides, the sunniest first; none where there is one side alone. */
export function sideTilesOf(input: {
  readonly layout: PanelLayout;
  readonly count: number;
  readonly kind: PanelKind;
  readonly document: StudioDocument;
  readonly scene: Pick<RoofScene, 'faces'>;
}): readonly SideTile[] {
  const { layout, count, kind, document, scene } = input;
  const sloped = layout.roofs.filter((offer) => offer.sides.length > 0);
  const groups = groupsOf(sloped, document);
  if (groups.length < 2) return [];
  const taken = rowsOffered(layout, count, kind.spec);
  const grounds = groundsOf(layout);
  const onSides = (rows: readonly RowDraft[], group: SideGroup): readonly Quad[] =>
    quadsOf(
      rows.filter(
        (row) =>
          row.on === group.offer.on && group.sides.some((side) => isFacing(grounds(row), side)),
      ),
      grounds,
      kind.spec,
    );
  return groups
    .map((group): SideTile => {
      const roof = document.roofs.findIndex((one) => one.id === group.offer.on);
      const faces = scene.faces.filter((face) => face.roof === roof);
      return {
        key: `${group.offer.on}:${group.way ?? 'top'}`,
        roof: group.offer.on,
        name: group.name,
        way: group.way,
        fits: group.sides.reduce((sum, side) => sum + side.fits, 0),
        sunPercent: Math.round(sunOf(group.sides) * PERCENT),
        on: group.sides.some((side) => !side.off),
        faces: group.sides
          .flatMap((side) => faces.slice(side.side, side.side + 1))
          .map((face) => face.corners),
        panels: onSides(taken, group),
        free: onSides(layout.rows, group),
      };
    })
    .sort((a, b) => b.sunPercent - a.sunPercent);
}

const isFacing = (ground: RowGround, side: RoofOfferSide): boolean =>
  Math.abs(ground.slopeDeg - side.slopeDeg) < SAME_DEG &&
  Math.abs(((ground.downDeg - side.facingDeg + 540) % 360) - 180) < SAME_DEG;
const SAME_DEG = 0.5;
