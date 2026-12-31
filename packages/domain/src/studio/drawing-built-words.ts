import type { Stored } from './roof-parts';
import type { ChangeSaid, DrawingStage, SiteChange } from './site-changes';

/** What the drawings say of what they are for, and of what is not as it was. */
export interface BuiltWords {
  /** In the frame of each sheet; `null`: what they are for is not read. */
  readonly status: (stage: Stored<DrawingStage> | null) => string;
  readonly title: string;
  /** What the changes are counted from: the version that was for construction, and the day it was said. */
  readonly since: (version: number, day: string | number) => string;
  /** No version was for construction: nothing tells what changed. */
  readonly noBase: string;
  readonly inDesign: string;
  readonly byHand: string;
  /** Where the design is as it was. */
  readonly none: string;
  /** Where nobody wrote one. */
  readonly noneByHand: string;
  readonly change: (change: ChangeSaid) => string;
  /** A change with the sheets that it is on. */
  readonly onSheets: (change: string, codes: SiteChange['codes']) => string;
}
