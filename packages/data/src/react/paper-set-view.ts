import type {
  BasisPaper,
  BomPaper,
  DrawingsPaper,
  EnergyPaper,
  HandoverPaper,
  RoofPaper,
} from '@raylinea/contracts';
import type {
  ConnectionNumbers,
  DesignSignKind,
  DrawingCode,
  DrawingReader,
  DrawnSheet,
  HandoverPaperKind,
  PapersAsked,
} from '@raylinea/domain';
import type { PaperHands, PaperOut } from './bom-papers-view';
import type { SheetLack } from './drawing-groups';
import type { ViewsLeftOut } from './drawings-view';
import type { ShadePage } from './energy-papers-view';
import type { RoofHouse } from './roof-papers-view';
import type { SupplySaving } from './use-supply-save';

/** The papers of a design for one reader, picked one by one, that leave the window as one PDF. */

/** Names a paper to a tick; `roof` stands with one of the building's roofs. */
export type PaperKey =
  | DrawingCode
  | 'bom'
  | 'energy'
  | 'basis'
  | `roof ${string}`
  | `handover ${HandoverPaperKind}`;

/** One paper that the design has. */
export type PaperOffered =
  /** By its first sheet. */
  | { readonly kind: 'drawing'; readonly sheet: DrawnSheet }
  | { readonly kind: 'bom' }
  | { readonly kind: 'energy' }
  | { readonly kind: 'basis' }
  | { readonly kind: 'roof'; readonly paper: RoofPaper }
  | { readonly kind: 'handover'; readonly what: HandoverPaperKind };

export interface PaperRow {
  readonly key: PaperKey;
  readonly offered: PaperOffered;
  readonly ticked: boolean;
  /** It waits for a sign, so nobody can put it in yet. */
  readonly waits: boolean;
}

/** What the reader's set has not, and why. */
export type PaperLack =
  | {
      readonly why: Exclude<SheetLack, 'la'>;
      readonly codes: readonly [DrawingCode, ...DrawingCode[]];
    }
  /** The design has no LA, or the list of parts has nothing for this reader. */
  | { readonly why: 'la' | 'bom' }
  /** What the year makes: no source knows it, or it could not be read (`lost`), whoever the set is for. */
  | { readonly why: 'energy'; readonly lost: boolean }
  /** The building has no certificate that is of it now; `old`: the one that it had before the design changed. */
  | { readonly why: 'roof'; readonly place: RoofHouse['place']; readonly old: RoofPaper | null }
  /** The certificates could not be read, or what they are of not worked out, whoever the set is for. */
  | { readonly why: 'roofs' }
  /** What the drawings are for could not be read, so the papers of a plant that is built are not ticked. */
  | { readonly why: 'stage' };

export interface PaperList {
  /** What this reader usually gets. */
  readonly own: readonly PaperRow[];
  /** What else the design has: a person puts it in. */
  readonly more: readonly PaperRow[];
  readonly lacks: readonly PaperLack[];
  /** The 3D views are still made: their sheet is in the list once they are. */
  readonly viewsComing: boolean;
  /** And the roof certificates are still read, or worked out. */
  readonly roofsComing: boolean;
}

/** What a person picks of a set. */
export interface PaperSetChoice {
  /** The papers that they put in, or left out, of what the reader usually gets. */
  readonly changed: ReadonlyMap<PaperKey, boolean>;
  /** The BOM has what things cost. */
  readonly withRates: boolean;
  /** What the power company knows the site by: typed for the cover of this paper, and never kept with the site. */
  readonly connection: ConnectionNumbers;
}

/** One press for the papers that are ticked. */
export interface PaperSetAsk {
  readonly use: 'look' | 'save' | 'send';
  readonly reader: DrawingReader;
  readonly drawings: readonly DrawingCode[];
  readonly bom: boolean;
  readonly energy: boolean;
  readonly basis: boolean;
  readonly roofs: readonly RoofPaper[];
  readonly handover: readonly HandoverPaperKind[];
  readonly withRates: boolean;
  /** For the cover; `null`: the set is for another reader than the power company, or has no cover. */
  readonly connection: ConnectionNumbers | null;
}

/** A paper of the set, made. */
export type PaperInSet =
  | { readonly kind: 'drawings'; readonly paper: DrawingsPaper }
  | { readonly kind: 'bom'; readonly paper: BomPaper }
  | { readonly kind: 'energy'; readonly paper: EnergyPaper }
  | { readonly kind: 'basis'; readonly paper: BasisPaper }
  | { readonly kind: 'roof'; readonly paper: RoofPaper }
  | { readonly kind: 'handover'; readonly paper: HandoverPaper };

/** What the papers that were made last have not. */
export interface LeftOutOfSet {
  /** The 3D views; `null`: nothing is missing. */
  readonly views: ViewsLeftOut | null;
  /** The page of the shade. */
  readonly shade: ShadePage;
}

/** The power company of the site, and what it asks. */
export interface PowerCompany {
  readonly operator: string | null;
  /** The ones that serve the site's state, with the one that the site has; `null`: it has no state and no company. */
  readonly operators: readonly string[] | null;
  /** The load that the site is allowed, as it was typed until it is kept; `wrong`: it is no load a site can have. */
  readonly load: { readonly typed: string; readonly wrong: boolean };
  /** Solar is more than the load that the site is allowed. */
  readonly over: { readonly kw: number; readonly loadKw: number } | null;
  /**
   * What a paper of its own says it wants; `null`: no company is told, its paper was not read, or that is for smaller
   * plants.
   */
  readonly asked: PapersAsked | null;
  /** The two are of the site, and kept there; `null`: this person may not change them, or the site has no pin yet. */
  readonly tell: {
    readonly operator: (operator: string) => void;
    /** The load as it was typed; `null`: taken away. */
    readonly load: (typed: string | null) => void;
  } | null;
  readonly saving: SupplySaving;
}

/** Whether there is anything to put on a paper; `coming`: it is still worked out, `lost`: it could not be read. */
export type PaperStands = 'coming' | 'has' | 'none' | 'lost';

export interface PaperSetScreen {
  readonly choice: PaperSetChoice;
  readonly company: PowerCompany;
  readonly energy: PaperStands;
  /** The list of parts, as this reader gets it. */
  readonly bom: PaperStands;
  /** The BOM of this reader may have what things cost, and this person may see it; `null`: it may not. */
  readonly rates: {
    /** The rates that were typed and are not saved: a paper has the saved ones. */
    readonly unsaved: number;
  } | null;
  /** The papers on the screen, one under the other, and the press that they came by; `null`: there are none. */
  readonly shown: { readonly ask: PaperSetAsk; readonly papers: readonly PaperInSet[] } | null;
  readonly leftOut: LeftOutOfSet;
  /** Where the last press stands. */
  readonly out: PaperOut<PaperSetAsk>;
  /** The signs that the server missed as it refused the drawings. */
  readonly missing: readonly DesignSignKind[];
  /** Whose signed certificate would not open, so the last press gave no PDF; `null`: that is not why. */
  readonly unreadable: RoofPaper['house'] | null;
  readonly moves: {
    readonly tick: (key: PaperKey, on: boolean) => void;
    readonly rates: (on: boolean) => void;
    readonly number: (which: keyof ConnectionNumbers, typed: string) => void;
    /** A press while one is out does nothing. The papers in sight are the ones that are saved. */
    readonly take: (ask: PaperSetAsk, hands: PaperHands) => void;
    readonly close: () => void;
  };
}
