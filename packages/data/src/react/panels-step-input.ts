import type { DesignSubjectWire } from '@raylinea/contracts';
import type {
  Coordinate,
  FormatPack,
  History,
  PanelFault,
  PanelMarketFacts,
  RoofFacts,
  RoofScene,
  StudioDocument,
} from '@raylinea/domain';
import type { PanelRowShown } from './panel-row-shown';
import type { ChangeAt } from './panels-screen-view';
import type { DesignYearRead } from './use-design-year';
import type { PanelGround } from './use-panel-design';
import type { PanelSuns } from './use-panel-suns';

/** What the Panels step reads of the studio it stands in. */
export interface PanelsInput {
  readonly document: StudioDocument | null;
  readonly latest: { readonly current: History<StudioDocument> | null };
  /** One change of the design; `false` where it was refused (a reader, or the save's size). */
  readonly change: (next: History<StudioDocument>) => boolean;
  /** A change past a limit of the design: the studio says it is full. */
  readonly setFull: (full: boolean) => void;
  /** The Panels step is in hand. */
  readonly here: boolean;
  readonly editable: boolean;
  /** A change is held for a question: what it shows may still be taken back. */
  readonly asking: boolean;
  /** What the host knows of the customer's need; `null` until the design is read. */
  readonly subject: DesignSubjectWire | null;
  readonly loadKw: number | null;
  readonly facts: PanelMarketFacts;
  /** What the strings on the panels are cut by. */
  readonly formats: Pick<FormatPack, 'wiring' | 'proposal'>;
  readonly roofFacts: RoofFacts;
  readonly scene: RoofScene;
  /** The design and its rows as the screen draws them, and whether from above. */
  readonly shown: StudioDocument | null;
  readonly stands: readonly PanelRowShown[];
  readonly flat: boolean;
  readonly pin: Coordinate | null;
  /** The design as the panel maths reads it; `null` while what it stands on is still read. */
  readonly ground: PanelGround | null;
  readonly sun: DesignYearRead;
  /** The sun of the rows as they stand. */
  readonly suns: PanelSuns;
  /** The roofs whose height is in doubt, each with the one to put right (`heightsInDoubtOf`); `null` until the map has read them. */
  readonly heightsInDoubt: ReadonlyMap<string, string> | null;
  /** The site lies south of the equator. */
  readonly southern: boolean;
  /** The placed panels that no longer fit (`usePanelCheck`). */
  readonly faults: readonly PanelFault[];
  /** Another step opened from here, or this one again (`use-later-steps.ts`). */
  readonly leadsBack: boolean;
  readonly changeAt: (at: ChangeAt) => void;
  readonly comeBack: () => void;
  /** A rod the Structure step asked for is done with: back there. */
  readonly rodDone: () => void;
}
