import {
  type LegShape,
  ownLegSizeOf,
  readFigure,
  STEEL_KG_M2,
  STEEL_NAME_MAX,
  STEEL_WALK_WIDTH_M,
  type SteelSize,
} from '@raylinea/domain';

/** *Your own size* as its boxes hold it: four numbers in mm and the weight a metre. A pipe has no `b`. */
export interface SteelOwnSize {
  readonly shape: LegShape;
  readonly h: string;
  readonly b: string | null;
  readonly t: string;
  readonly lip: string | null;
  readonly kgM: string;
}

/** What no reader takes stays no number, which every range refuses. */
const read = (typed: string): number => readFigure(typed) ?? Number.NaN;

/** The section typed, `null` while a box holds no number or one outside a reader's ranges. */
export function ownSizeOf(
  { shape, h, b, t, lip, kgM }: SteelOwnSize,
  like: Pick<SteelSize, 'mat' | 'grade'>,
): SteelSize | null {
  return ownLegSizeOf(
    {
      shape,
      h: read(h),
      b: read(b ?? h),
      t: read(t),
      lip: lip === null ? null : read(lip),
      kgM: read(kgM),
    },
    like,
  );
}

/** A walkway's own grating as its boxes hold it: its name, its kilos a square metre and its width in metres. */
export interface WalkOwnTyped {
  readonly name: string;
  readonly kgM2: string;
  readonly widthM: string;
}

/** The first box of a walkway's own grating that cannot be used as it stands. */
export type WalkOwnWrong = keyof WalkOwnTyped;

/** The grating typed, or the first of its boxes that is wrong. */
export function walkOwnOf(typed: WalkOwnTyped):
  | { readonly wrong: WalkOwnWrong }
  | {
      readonly wrong: null;
      readonly name: string;
      readonly kgM2: number;
      readonly widthM: number;
    } {
  const name = typed.name.trim().slice(0, STEEL_NAME_MAX);
  const kgM2 = read(typed.kgM2);
  const widthM = read(typed.widthM);
  const inside = (value: number, { min, max }: { readonly min: number; readonly max: number }) =>
    value >= min && value <= max;
  if (name === '') return { wrong: 'name' };
  if (!inside(kgM2, STEEL_KG_M2)) return { wrong: 'kgM2' };
  if (!inside(widthM, STEEL_WALK_WIDTH_M)) return { wrong: 'widthM' };
  return { wrong: null, name, kgM2, widthM };
}
