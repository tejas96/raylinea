import type { ResolvedCatalogItemWire } from '@raylinea/contracts';
import {
  PANEL_FACT_MAX,
  PANEL_FACT_MIN,
  PANEL_MARKS_READ_MAX,
  PANEL_SIDE_MAX_MM,
  PANEL_SIDE_MIN_MM,
  PANEL_WATT_MAX,
  type PanelFacts,
  type PanelKind,
} from '@raylinea/domain';

/**
 * A panel of the company's catalog as the studio keeps it: the host's side of the wall,
 * because the studio never reads a catalog. Its numbers are copied, so a design never changes when the
 * catalog does. One the datasheet lacks, or one no panel has — a length typed in centimetres — is
 * `null`: a person fills it in, and a save that held it would be refused.
 */
export interface PanelOffered {
  /** Its catalog item's id, or for a panel only the design holds, that panel's own. */
  readonly key: string;
  readonly item: string | null;
  readonly brand: string;
  readonly model: string;
  readonly marks: readonly string[];
  readonly spec: PanelFacts;
  /** The numbers of `spec` a person typed here, which no newer catalog number takes away. */
  readonly filledIn: PanelKind['filledIn'];
  /** The company's price of one; `null` for a reader who is shown none, or where none is set. */
  readonly price: { readonly amount: string; readonly currencyCode: string } | null;
  /** What the catalog says of buying it now; a panel of the company's own has no word. */
  readonly stock: 'out_of_stock' | 'discontinued' | null;
  readonly preferred: boolean;
}

const inRange = (value: number | undefined, least: number, most: number): number | null =>
  value === undefined || !Number.isFinite(value) || value < least || value > most ? null : value;

const fact = (value: number | undefined) => inRange(value, PANEL_FACT_MIN, PANEL_FACT_MAX);
const side = (value: number) => inRange(value, PANEL_SIDE_MIN_MM, PANEL_SIDE_MAX_MM);

/** A catalog item as a panel to pick; `null` for any other kind of item. */
export function panelOfferedOf(item: ResolvedCatalogItemWire): PanelOffered | null {
  const { spec, rate } = item;
  if (spec.kind !== 'panel') return null;
  const { availability } = item;
  return {
    key: item.id,
    item: item.id,
    brand: item.brand,
    model: item.model,
    marks: item.certifications.map(({ scheme }) => scheme).slice(0, PANEL_MARKS_READ_MAX),
    spec: {
      watt: inRange(spec.watt, 1, PANEL_WATT_MAX),
      lengthMm: side(spec.lengthMm),
      widthMm: side(spec.widthMm),
      technology: spec.technology,
      weightKg: fact(spec.weightKg),
      vocV: fact(spec.vocV),
      vmpV: fact(spec.vmpV),
      iscA: fact(spec.iscA),
      impA: fact(spec.impA),
      tempCoeffVocPct: fact(spec.tempCoeffVocPct),
      tempCoeffPmaxPct: fact(spec.tempCoeffPmaxPct),
      bifacialityPct: fact(spec.bifacialityPct),
      warrantyYears: fact(spec.warrantyYears),
      maxSystemV: fact(spec.maxSystemV),
      maxFuseA: fact(spec.maxFuseA),
      firstYearFallPct: fact(spec.firstYearFallPct),
      yearlyFallPct: fact(spec.yearlyFallPct),
    },
    filledIn: [],
    price: rate == null ? null : { amount: rate.amount, currencyCode: rate.currencyCode },
    stock: availability === null || availability === 'available' ? null : availability,
    preferred: item.preferred,
  };
}

/** A panel the design already uses, as one to pick: it stays usable where the catalog cannot be read. */
export function panelOfDesign(kind: PanelKind): PanelOffered {
  return {
    key: kind.item ?? kind.id,
    item: kind.item,
    brand: kind.brand,
    model: kind.model,
    marks: kind.marks,
    spec: kind.spec,
    filledIn: kind.filledIn,
    price: null,
    stock: null,
    preferred: false,
  };
}

/** The numbers a person filled in here laid over the datasheet's own. */
export function panelFilledIn(
  offered: PanelOffered,
  filled: Partial<PanelFacts> | undefined,
): PanelOffered {
  if (filled === undefined) return offered;
  const names = new Set([...offered.filledIn, ...(Object.keys(filled) as (keyof PanelFacts)[])]);
  return { ...offered, spec: { ...offered.spec, ...filled }, filledIn: [...names] };
}

/** The panel as the design saves it, under `id`. */
export function panelKindFrom(offered: PanelOffered, id: string): PanelKind {
  const { item, brand, model, marks, spec, filledIn } = offered;
  return { id, item, brand, model, marks, spec, filledIn };
}

/** A panel can be laid once its watts, its length and its width are known. */
export const panelSized = ({ spec }: Pick<PanelOffered, 'spec'>): boolean =>
  spec.watt !== null && spec.lengthMm !== null && spec.widthMm !== null;
