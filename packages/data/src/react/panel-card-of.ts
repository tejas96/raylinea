import type { DesignSubjectWire } from '@raylinea/contracts';
import {
  type CountedLayout,
  kwBeside,
  materialFragile,
  type PanelKind,
  type PanelLayout,
  type PanelLineFacts,
  type PanelLineSaid,
  type PanelMarketFacts,
  type PanelNeed,
  type PanelRow,
  type PanelsYear,
  panelLinesOf,
  panelsOf,
  type RoofFacts,
  type RoofMaterial,
  type RoofMounting,
  type RoofName,
  type RoofOffer,
  type RowDraft,
  roofMaterialNow,
  roofNameOf,
  roofShapeNow,
  roofsOffered,
  type StudioDocument,
  tallIn,
  unitsCoveredPercent,
} from '@raylinea/domain';
import { roofMountingOf } from '@raylinea/domain/studio-kernel';
import type { CardKept } from './card-kept';
import type { NothingFits, PanelsCover, PanelsMade, RoofWithNone } from './panel-card-view';
import type { PanelOffered } from './panel-kind-of';
import type { RoofToLay } from './panels-asks';
import type { PanelCatalog } from './use-panel-catalog';

/** What the card says of the layout it offers: its need, its lines, its one line of what the roof is made of. */

/** What the host knows of the customer's need, as the studio reads it. */
export const needOf = (subject: DesignSubjectWire | null, loadKw: number | null): PanelNeed => ({
  monthlyUnitsKwh: subject?.monthlyUnitsKwh ?? null,
  loadKw: loadKw !== null && loadKw > 0 ? loadKw : null,
  isHome: subject?.isHome ?? null,
  incentiveCapKw: subject?.incentiveCapKw ?? null,
});

const WATTS_PER_KW = 1_000;

/** What one panel in full sun on the best plane makes in a year; `null` where the place's energy is not known. */
export const kwhPerPanelOf = (watt: number, kwhPerKwp: number | null): number | null =>
  kwhPerKwp === null ? null : (watt / WATTS_PER_KW) * kwhPerKwp;

/** A layout as the count reads it. */
export const countedOf = (
  layout: PanelLayout,
  watt: number,
  kwhPerPanel: number | null,
  standing: PanelsYear,
): CountedLayout => ({
  fits: layout.order.length,
  watt,
  standingKw: standing.kw,
  kwhAfter:
    kwhPerPanel === null || standing.kwh === null
      ? null
      : layout.worthAfter.map((worth) => (standing.kwh ?? 0) + worth * kwhPerPanel),
});

/** What the panels do for the customer: the bill they cover, else the load they stay inside or go over. */
export function coverOf(
  subject: DesignSubjectWire | null,
  need: PanelNeed,
  kw: number,
  kwh: number | null,
  whole: boolean,
): PanelsCover | null {
  const percent = unitsCoveredPercent(need, kwh);
  const { monthlyBill, currencyCode, tariffPerKwh } = subject ?? {};
  if (percent !== null && monthlyBill !== undefined && currencyCode !== undefined) {
    return {
      kind: 'bill',
      percent,
      bill: { amount: monthlyBill, currencyCode },
      tariff: tariffPerKwh ?? null,
    };
  }
  const { loadKw } = need;
  if (loadKw !== null) return { kind: 'load', kw: loadKw, over: kw > loadKw };
  return whole ? { kind: 'roof' } : null;
}

/** The roofs a layout's first panels stand on, as the maths found each. */
export const usedOf = (layout: PanelLayout, count: number): readonly RoofOffer[] => {
  const on = roofsOffered(layout, count);
  return layout.roofs.filter((roof) => on.has(roof.on));
};

/** What holds by its own mass: nothing is fixed to the roof. */
const BY_WEIGHT: ReadonlySet<PanelRow['hold']> = new Set(['blocks', 'weights']);
/** A roof of sheets or tiles: the panels hang on them and on what carries them. */
const SHEETS: ReadonlySet<RoofMounting> = new Set(['metal', 'tile', 'cement']);

/** The lines the card says: the strings that go first, for that is work undone, then the most serious. */
export function linesOf(input: {
  readonly layout: PanelLayout;
  readonly count: number;
  readonly panel: PanelOffered;
  readonly need: PanelNeed;
  readonly facts: PanelMarketFacts;
  readonly catalog: Pick<PanelCatalog, 'marks'>;
  readonly marksFirst: readonly string[];
  readonly document: StudioDocument;
  readonly roofFacts: RoofFacts;
  /** The rows on offer, and the panel they are laid with; a row that stays names its own. */
  readonly rows: readonly RowDraft[];
  readonly kind: PanelKind | null;
  readonly standingKw: number;
  /** The rows that stay on these roofs. */
  readonly kept: CardKept;
  /** The roofs whose height is in doubt, each with the one to put right; `null` until the map has read them. */
  readonly heightsInDoubt: ReadonlyMap<string, string> | null;
}): readonly PanelLineSaid[] {
  const { layout, count, panel, need, facts, document, rows } = input;
  const used = usedOf(layout, count);
  const isUsed = new Set(used.map(({ on }) => on));
  const materials = new Map(document.roofs.map((roof) => [roof.id, roofMaterialNow(roof)]));
  const fragile = used.map(({ on }) => materials.get(on)).find(isFragileOne) ?? null;
  const counted = new Map(input.catalog.marks.map((mark) => [mark.scheme, mark.count]));
  const sides = used.flatMap((roof) => roof.sides.filter((side) => side.fits > 0));
  const [only] = sides;
  const lifelined = new Set(
    panelsOf(document).safety.lines.flatMap(({ kind, on }) => (kind === 'lifeline' ? [on] : [])),
  );
  return panelLinesOf({
    kw: kwBeside(count, panel.spec.watt ?? 0, input.standingKw),
    need,
    panel: facts,
    openEdge: used.some((roof) => roof.openEdge),
    wallUnchecked: used.filter((roof) => roof.wallUnchecked && !roof.openEdge).map(({ on }) => on),
    heightInDoubt: [...new Set(used.flatMap(({ on }) => input.heightsInDoubt?.get(on) ?? []))],
    shut: used.reduce((sum, roof) => sum + roof.shut, 0),
    tall: tallIn(rows, {
      facts,
      kinds: panelsOf(document).kinds.concat(input.kind ?? []),
      among: rows,
      // Rows only offered: no frame stands under them yet.
      readyOf: () => null,
    }),
    lifeline: used.some((roof) => roof.sides.length > 0 && !lifelined.has(roof.on)),
    wind: rows.some((row) => BY_WEIGHT.has(row.hold)),
    bolts: rows.some((row) => row.hold === 'bolted'),
    sheet: document.roofs.some((roof) => isUsed.has(roof.id) && SHEETS.has(roofMountingOf(roof))),
    flatOnLevel: used.some((roof) => roof.hold === 'flat_on' && roof.sides.length === 0),
    fragile,
    lacks: facts.netMetering.marks
      .filter((mark) => !panel.marks.includes(mark))
      .map((mark) => ({ mark, nowhere: counted.get(mark) === 0 })),
    lacksIncentive:
      need.isHome === true
        ? (input.marksFirst.find((mark) => !panel.marks.includes(mark)) ?? null)
        : null,
    oneSide: sides.length === 1 && only !== undefined ? only.share : null,
    noWayUp: used.filter((roof) => roof.noWayUp).map((roof) => roof.on),
    stringsGo: stringsGoing(document, isUsed, input.kept),
  });
}

/** How many strings have a panel on a row that goes for the new ones, and whether none keeps another. */
function stringsGoing(
  document: StudioDocument,
  laidOn: ReadonlySet<string>,
  { stays, again }: CardKept,
): PanelLineFacts['stringsGo'] {
  const stay = new Set([...stays, ...again].map(({ id }) => id));
  const rows = panelsOf(document).rows.filter(({ id, on }) => laidOn.has(on) && !stay.has(id));
  const go = new Set(rows.map(({ id }) => id));
  const strings = document.wiring?.strings ?? [];
  return {
    count: strings.filter(({ runs }) => runs.some(({ row }) => go.has(row))).length,
    all: strings.every(({ runs }) => runs.every(({ row }) => go.has(row))),
  };
}

/** The names of some roofs of the design, in its order. */
export const roofNamesOf = (
  document: StudioDocument | null,
  ids: readonly string[],
): readonly RoofName[] =>
  document?.roofs.flatMap(({ id }, i) =>
    ids.includes(id) ? (roofNameOf(document, i) ?? []) : [],
  ) ?? [];

const isFragileOne = (material: RoofMaterial | undefined): material is RoofMaterial =>
  material !== undefined && materialFragile(material);

/** What the roofs are made of, in one line: said where they are all alike, and it is worth a word. */
export function madeOf(
  roofs: readonly RoofToLay[],
  facts: RoofFacts,
  layout: PanelLayout | null,
): PanelsMade | null {
  const [first] = roofs;
  if (first === undefined || first.hold === null) return null;
  const material = roofMaterialNow(first.roof);
  const shape = roofShapeNow(first.roof, facts);
  const alike = roofs.every(
    ({ roof }) => roofMaterialNow(roof) === material && roofShapeNow(roof, facts) === shape,
  );
  // A plain slab needs no word: its ways to hold the panels are right below.
  if (!alike || (first.hold !== 'flat_on' && PLAIN.has(material))) return null;
  // A material with no name of its own has nothing to say here.
  if (material === 'other' && first.roof.material?.name == null) return null;
  const sides = layout?.roofs.flatMap((roof) => roof.sides) ?? [];
  const slopes = new Set(sides.map((side) => Math.round(side.slopeDeg)));
  const [slope] = slopes;
  return {
    material,
    named: first.roof.material?.name ?? null,
    shape,
    hold: first.hold,
    slopeDeg: slopes.size === 1 && slope !== undefined ? slope : null,
  };
}

const PLAIN: ReadonlySet<RoofMaterial> = new Set(['rcc', 'brick_terrace', 'stone_slab']);

/** The roofs that take no panel, each with its reason; a stair room's top is not spoken of. */
export function noneOf(
  layout: PanelLayout | null,
  document: StudioDocument,
): readonly RoofWithNone[] {
  return (layout?.roofs ?? []).flatMap((offer): RoofWithNone[] => {
    const index = document.roofs.findIndex((roof) => roof.id === offer.on);
    const roof = document.roofs[index];
    const name = roofNameOf(document, index);
    if (offer.none === null || offer.none === 'no_wall' || !roof || name === null) return [];
    const material = roofMaterialNow(roof);
    const named = roof.material?.name ?? null;
    return [{ roof: offer.on, name, why: offer.none, material, named }];
  });
}

/**
 * Not one panel fits anywhere: the roof one act helps most, and what is in the way. Where only shade
 * is, the person may still use it; else the first roof that could hold panels.
 */
export function nothingFitsOn(
  layout: PanelLayout | null,
  document: StudioDocument,
  heightsInDoubt: ReadonlyMap<string, string> | null,
): NothingFits | null {
  if (layout === null || layout.order.length > 0) return null;
  const shadeFirst = [...layout.roofs].sort(
    (a, b) => Number(b.tight?.why === 'shade') - Number(a.tight?.why === 'shade'),
  );
  for (const { on, tight } of shadeFirst) {
    const name = roofNameOf(
      document,
      document.roofs.findIndex((roof) => roof.id === on),
    );
    if (tight === null || name === null) continue;
    return { ...tight, roof: on, name, heightInDoubt: heightsInDoubt?.has(on) ?? false };
  }
  return null;
}
