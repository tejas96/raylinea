import {
  type CleatSide,
  type PartScope,
  STEEL_SLAB_FEET,
  type SteelBolt,
  type SteelBracesWord,
  type SteelFloor,
  type SteelJoint,
  type SteelPick,
  type SteelRowNumber,
  type TentSide,
} from '@raylinea/domain';

/** The switch pinned above *Undo* and *Done*: its choices, the one on, and the rows *All* reaches. */
export interface SteelScopeView {
  readonly scopes: readonly PartScope[];
  readonly on: PartScope;
  /** How many rows *All rows* changes. */
  readonly rows: number;
  /** Rows with a change of their own that *All rows* leaves as it is: "1 keeps yours". */
  readonly keep: number;
}

/** The tables an act goes to, by their place in the made steel: every one, or these. */
export type SteelTablesTo = 'all' | readonly number[];

/** An empty bay of a table: the space between two lines of legs along the row, with no brace in it. */
export interface SteelBay {
  readonly table: number;
  /** The bay's first line of legs, by its place along the row. */
  readonly line: number;
  /** The side of a tent it is on. */
  readonly side: TentSide;
}

/** How a row's braces stand: none, by the rule (the first bay and every third), or in every bay. */
export type SteelBracesWay = SteelBracesWord | 'rule';

/** The feet the sheet offers on a slab: blocks, tied blocks, bolts. */
export const STEEL_FEET_CHOICES = STEEL_SLAB_FEET;
export type SteelFeetChoice = (typeof STEEL_FEET_CHOICES)[number];

/** The acts of the changes by hand of rows, joints and feet. Each change is one Undo step. */
export interface SteelRowsMoves {
  /** A row's sheet: from a tap on its row, or from All steel. */
  readonly openRow: (table: number, fromList: boolean) => void;
  /** The scope switch of the sheet at the foot. */
  readonly scope: (scope: PartScope) => void;
  /** A row's spacing or its ends; `null` back to automatic. `again`: the legs a hand wrote are spaced anew. */
  readonly rowNumber: (number: SteelRowNumber, metres: number | null, again: boolean) => void;
  /** One purlin fewer or more under each panel. */
  readonly purlins: (by: 1 | -1) => void;
  readonly braces: (way: SteelBracesWay) => void;
  readonly shield: (on: boolean) => void;
  /** One bolt of the joint open — leg to rafter by its side of the cleat plate — or back to them all. */
  readonly openBolt: (joint: SteelJoint | null, side?: CleatSide) => void;
  /**
   * A joint's bolt: its size, length and how many — leg to rafter, `long` through the plate and the
   * leg and `rafterLong` through the plate and the rafter; its torque follows the pack's table.
   */
  readonly bolt: (
    joint: SteelJoint,
    bolt: Pick<SteelBolt, 'd' | 'long' | 'n' | 'rafterLong'>,
  ) => void;
  /** The feet; a block's size. */
  readonly foot: (choice: SteelFeetChoice, blockMm?: readonly [number, number, number]) => void;
  /** The slab's thickness, and whether cables or hollows run in it. */
  readonly slab: (mm: number | null, has?: SteelFloor['slabHas'] | null) => void;
  /** A side of the column stubs a cap is cast on, of the roof of the foot open. */
  readonly stub: (side: 'long' | 'wide', mm: number) => void;
  /** All steel, a row lit or picked there, *Pick all*, *Change them*. */
  readonly openRows: () => void;
  readonly lightRow: (table: number) => void;
  readonly pickRows: (tables: readonly number[] | null) => void;
  readonly changeThem: () => void;
  /**
   * On the card that changes the steel: keep the rows changed by hand on the roof it acts on (that roof
   * alone), or *No steel*.
   */
  readonly keepOwn: (keep: boolean) => void;
  readonly noSteel: () => void;
  /** *All automatic*, after its question: every row's hand taken back. */
  readonly allAutomatic: () => void;
  /** The floor's fall: 1 in N, or level (`null`). */
  readonly openSlope: (roof: string) => void;
  readonly fall: (oneIn: number | null) => void;
  /** *Split it*, or *The joint is not here*. */
  readonly split: () => void;
  readonly notHere: () => void;
  /** Every panel held by clamps on the purlins, or by bolts through its own holes. */
  readonly holdPanels: (hold: 'clamps' | 'bolts') => void;
  /** The picked part's own acts: a purlin moved by so many metres, added or taken out. */
  readonly purlinBy: (metres: number) => void;
  readonly purlinAdd: () => void;
  readonly purlinDrop: () => void;
  /** A brace off, or one put in the next bay with none. */
  readonly braceDrop: () => void;
  readonly braceCopy: () => void;
  /** A tap on an empty bay of a table: a brace in the bay that starts at this line. */
  readonly braceAt: (bay: SteelBay) => void;
  /** A long bar's join moved by so many metres, or taken out. */
  readonly joinBy: (metres: number) => void;
  readonly joinDrop: () => void;
  /** *Heat gap here* on a picked join: the row as two at the panel gap nearest it, the heat gap between. */
  readonly heatGap: () => void;
  /**
   * Every one of these tables whose bars run past the longest run (`all`: of the design) cut into the
   * fewest rows that are not, a heat gap between them: one change.
   */
  readonly splitLong: (to: SteelTablesTo) => void;
  /** Every two tables of the design too near end to end for an end clamp on each moved apart: one change. */
  readonly moveApart: () => void;
  /** A beam moved one line along, or taken away. */
  readonly beamBy: (by: 1 | -1) => void;
  readonly beamDrop: () => void;
  /** The rod moved by so many metres east and north, at another height, or taken out. */
  readonly rodBy: (east: number, north: number) => void;
  readonly rodHeight: (metres: number) => void;
  readonly rodDrop: () => void;
  /** The bolts of a part's joint, and what a leg stands on (*Foot* on a leg's pill). */
  readonly openJointOf: (pick: SteelPick) => void;
  readonly openFeetOf: (pick: SteelPick) => void;
  /** A rod on its own foot: the one a finger picked in 3D, or (`null`, More's *Lightning rod*) the first. */
  readonly openRod: (id: string | null) => void;
}
