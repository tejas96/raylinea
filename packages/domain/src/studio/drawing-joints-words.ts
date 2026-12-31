import type { SteelCoat, SteelFixing } from '../format/steel-facts';
import type { SteelBarKind, SteelPartName } from './steel-parts';

/** What the connection details say: each joint of the steel by its name, its parts, its holes and its bolts. */

/** What a leg's foot stands on. */
export type FootOn = 'block' | 'column' | 'slab';
/** What holds a base plate down, and what holds the rest of the steel. */
export type JointBolt = 'j_bolt' | 'anchor' | 'bolt';

export interface JointsWords {
  readonly name: {
    readonly foot: Readonly<Record<FootOn, string>>;
    /** Two bars that meet, by their parts. */
    readonly pair: (one: SteelBarKind, other: SteelBarKind) => string;
    readonly clamp: Readonly<Record<'mid' | 'end' | 'panel_bolt', string>>;
    /** What holds a rail to a roof, by its kind. */
    readonly holder: (kind: SteelPartName) => string;
  };
  /** A bar of a joint with its section, and how many of the joint there are. */
  readonly bar: (part: SteelBarKind, section: string) => string;
  readonly many: (count: number) => string;
  /** On a joint that an engineer draws. */
  readonly waits: string;
  /** What stands on the picture itself. */
  readonly view: Readonly<
    Record<
      'plate' | 'cleatPlate' | 'angle' | 'splice' | 'sleeve' | 'panel' | 'slab' | 'roof',
      string
    >
  >;
  readonly says: {
    readonly block: (size: string, concrete: string) => string;
    readonly plate: (size: string, holes: number, mm: number) => string;
    readonly cleatPlate: (size: string, holes: number, mm: number) => string;
    readonly angle: (section: string, mm: number) => string;
    readonly angleHoles: (mm: number) => string;
    readonly splice: (section: string, mm: number) => string;
    readonly sleeve: (section: string, mm: number) => string;
    /** So many bolts, with their torque; `null`: their maker gives it. */
    readonly bolts: (of: JointBolt, count: number, name: string, nm: number | null) => string;
    readonly boltsIn: (
      part: SteelBarKind,
      count: number,
      name: string,
      nm: number | null,
    ) => string;
    readonly washer: (side: number, thick: number) => string;
    /** On a hole that is longer than its bolt. */
    readonly slotWasher: (side: number, thick: number) => string;
    readonly holes: (part: SteelBarKind, mm: number) => string;
    readonly slots: (part: SteelBarKind, wide: number, long: number) => string;
    readonly weld: Readonly<Record<SteelCoat, string>>;
    readonly tied: (bars: number, mm: number, deep: number) => string;
    readonly grout: string;
    readonly soil: (mm: number) => string;
    /** A closed tube is not pressed flat by its bolt. */
    readonly crush: string;
    readonly gap: (mm: number) => string;
    readonly out: (mm: number) => string;
    readonly frame: (mm: number | null) => string;
    readonly braceEnd: (part: SteelBarKind, mm: number) => string;
    readonly byMaker: string;
  };
  readonly bolts: {
    readonly title: string;
    readonly bolt: string;
    readonly joint: string;
    readonly nm: string;
    /** In the place of a torque that only the maker gives. */
    readonly maker: string;
  };
  readonly plates: {
    readonly title: string;
    readonly part: string;
    readonly mm: string;
    readonly nos: string;
    readonly name: Readonly<Record<'plate' | 'cleatPlate' | 'angle' | 'splice' | 'sleeve', string>>;
  };
  /** What fixes a rail's holders to the roof. */
  readonly fixings: {
    readonly title: string;
    readonly name: (kind: SteelFixing | 'hanger' | 'hanger_resin') => string;
  };
  readonly feet: { readonly title: string; readonly load: string; readonly concrete: string };
  readonly notes: Readonly<
    Record<'scale' | 'fromTop' | 'maker' | 'paint' | 'engineer' | 'kit' | 'rails', string>
  > & {
    /** Tables whose joints an engineer draws. */
    readonly byEngineer: (tables: string) => string;
  };
}
