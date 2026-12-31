import type { DrawingHeadSaid } from '@raylinea/domain';
import type { PaperSigns } from './paper';

/** What the frame of a design's drawings says of the design: the screens read it, and the words of a sheet say it. */
export interface DrawingsAbout {
  /** `null`: not read. */
  readonly company: DrawingHeadSaid['company'];
  readonly customer: string | null;
  readonly kwp: number;
  readonly site: string | null;
  readonly madeBy: string | null;
  /** Who gave each sign; `null`: not read. */
  readonly signs: PaperSigns | null;
  /** The red faults of Wiring, without its warnings; `null`: nobody has counted them. */
  readonly wiringFaults: number | null;
  readonly stage: DrawingHeadSaid['stage'];
}

/** What the drawings read of outside the design. */
export type DrawingsPart = 'place' | 'year' | 'company' | 'signs' | 'stage';
