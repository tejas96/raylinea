import type {
  BatterySpec,
  InverterSpec,
  MicroInverterSpec,
  OptimiserSpec,
} from '../studio/device-sheets';
import type { ComponentKind, PanelTechnology } from './vocabulary';

/**
 * What each kind of catalog item says of itself. An envelope holds specs only. A
 * price is the tenant's dated rate entry, never a spec; a certification is its own row; stock
 * state is the item's, not the datasheet's. The envelope carries its own `kind`, so a stored spec is
 * read whole without its row. The studio's own devices are `studio/device-sheets.ts`'s.
 *
 * A fact added later is optional, or every stored row stops parsing. One that is missing reads as
 * "not known", never as zero: the studio then takes a careful guess and says so.
 */

export interface PanelSpec {
  readonly kind: 'panel';
  /** Nameplate power at standard test conditions. */
  readonly watt: number;
  readonly technology: PanelTechnology;
  readonly lengthMm: number;
  readonly widthMm: number;
  readonly vocV: number;
  readonly vmpV: number;
  readonly iscA: number;
  readonly impA: number;
  /** %/°C, negative for every real module; string sizing's cold-morning Voc depends on it. */
  readonly tempCoeffVocPct: number;
  /** %/°C. Optional: without it string sizing labels its window estimated, never borrows Voc's. */
  readonly tempCoeffPmaxPct?: number;
  /** Rear output as a share of the front. Absent means the module makes no power from its back. */
  readonly bifacialityPct?: number;
  readonly warrantyYears?: number;
  readonly weightKg?: number;
  /** The most volts the panel may stand in a string. */
  readonly maxSystemV?: number;
  /** The largest fuse its string may have. */
  readonly maxFuseA?: number;
  /** The power it loses in its first year, as its warranty says, in percent. */
  readonly firstYearFallPct?: number;
  /** What it loses in each year after the first, in percent. */
  readonly yearlyFallPct?: number;
}

/** One envelope per kind: a kind added to `COMPONENT_KINDS` fails to compile here until it has one. */
export interface CatalogSpecs {
  readonly panel: PanelSpec;
  readonly inverter: InverterSpec;
  readonly battery: BatterySpec;
  readonly micro_inverter: MicroInverterSpec;
  readonly optimiser: OptimiserSpec;
}
export type CatalogSpec = CatalogSpecs[ComponentKind];

type Named<Shape> = keyof Shape & string;
/** A group of facts, `mppt` or `battery`: one level deep, never a group inside a group. */
type Grouped<Value> = Extract<NonNullable<Value>, object>;
type PathOf<Key extends string, Value> = [Grouped<Value>] extends [never]
  ? Key
  : `${Key}.${Named<Grouped<Value>>}`;
type LeftOut<Shape> = {
  [Key in Named<Shape>]-?: undefined extends Shape[Key] ? Key : never;
}[Named<Shape>];

/** The dotted path of every fact in a shape, `mppt.maxV` for one inside a group. */
type PathsIn<Shape> = { [Key in Named<Shape>]-?: PathOf<Key, Shape[Key]> }[Named<Shape>];

/** The same, for the facts a shape may leave out: a group left out leaves out all of its own. */
type OptionalPathsIn<Shape> = {
  [Key in Named<Shape>]-?: undefined extends Shape[Key]
    ? PathOf<Key, Shape[Key]>
    : [Grouped<Shape[Key]>] extends [never]
      ? never
      : `${Key}.${LeftOut<Grouped<Shape[Key]>>}`;
}[Named<Shape>];

/** The facts that are a choice from a closed set, never an open number or a line of words. */
type ChoicesIn<Shape> = {
  [Key in Named<Shape>]-?: string extends Shape[Key]
    ? never
    : number extends Shape[Key]
      ? never
      : [Grouped<Shape[Key]>] extends [never]
        ? Key
        : never;
}[Named<Shape>];

/**
 * A fact by its dotted path. Every list written by hand over the facts — the form's fields, their words,
 * the import's columns — is keyed by it, so a fact nobody gave a field does not compile.
 */
export type SpecPath<Kind extends ComponentKind = ComponentKind> = Kind extends ComponentKind
  ? Exclude<PathsIn<CatalogSpecs[Kind]>, 'kind'>
  : never;
export type OptionalSpecPath<Kind extends ComponentKind = ComponentKind> =
  Kind extends ComponentKind ? OptionalPathsIn<CatalogSpecs[Kind]> : never;
export type ChoiceSpecPath = {
  [Kind in ComponentKind]: Exclude<ChoicesIn<CatalogSpecs[Kind]>, 'kind'>;
}[ComponentKind];
