import type {
  FootKind,
  FootReach,
  SlabUndrilled,
  SteelFloor,
  SteelTiedWhy,
} from '@raylinea/domain';
import type { SteelStormSaid } from './steel-roofs-view';
import type { SteelFeetChoice, SteelScopeView } from './steel-rows-moves-view';

/** What the sheet of a leg's feet shows: what it stands on, the slab under it, and what the feet weigh. */

/** A block size offered, mm, with its own weight. */
export interface SteelBlockChoice {
  readonly mm: readonly [number, number, number];
  readonly kg: number;
  readonly on: boolean;
}

/** What a leg stands on, bolts and the slab. */
export interface SteelFeetView {
  readonly kind: FootKind;
  /** The three feet of a slab; empty where the leg stands on another floor (a mat, a roof's own foot). */
  readonly choices: readonly SteelFeetChoice[];
  readonly blocks: readonly SteelBlockChoice[];
  /** The leg's block touches the leg's beside it: the two are cast as one. */
  readonly shared: boolean;
  /** Bars a tied block takes into the slab. */
  readonly tiedBars: number;
  /**
   * The slab the foot goes into, by its bolts or a tied block's bars (`of`): its thickness (`null`: not
   * said), the start, how deep they go, and the most the slab takes (`null` while its thickness is not said).
   */
  readonly slab: {
    readonly of: FootReach;
    readonly mm: number | null;
    readonly startMm: number;
    readonly has: NonNullable<SteelFloor['slabHas']> | null;
    readonly depthMm: number;
    readonly mostMm: number | null;
    readonly sharePct: number;
  } | null;
  /** This kind of foot goes into the slab. */
  readonly drills: boolean;
  /** Why nothing is drilled into its slab: bolts and a tied block say so, plain blocks never speak of tying. */
  readonly undrilled: SlabUndrilled | null;
  /** A cap on a column stub: the stub's long and wide sides as said (`null`: the start stands). */
  readonly stub: { readonly sides: readonly (number | null)[]; readonly startMm: number } | null;
  /** A garden's raised block: how far it rises over the soil; `null` for any other foot. */
  readonly aboveSoilMm: number | null;
  /** Its roof, by id: the slab is said of its floor. */
  readonly roof: string;
  /** Blocks on the roof and their weight; on bolts, how many and how much longer the legs are. */
  readonly count: { readonly feet: number; readonly kg: number | null; readonly longerM: number };
  /** Feet start tied, and why. */
  readonly tied: SteelTiedWhy | null;
  /** Feet start plain because a storm fact is not in: said as the card says it. */
  readonly storm: SteelStormSaid | null;
  readonly scope: SteelScopeView;
}
