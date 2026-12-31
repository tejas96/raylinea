import type { DesignSignKind, DrawingHeadSaid } from '@raylinea/domain';
import type { PaperSign } from './bom-paper';

/** What the frame of a design's drawings says of the design: the screens read it, and the words of a sheet say it. */
export interface DrawingsAbout {
  /** `null`: not read. */
  readonly company: DrawingHeadSaid['company'];
  readonly customer: string | null;
  readonly kwp: number;
  readonly site: string | null;
  readonly madeBy: string | null;
  /** Who gave each sign; `null`: not read. */
  readonly signs: Readonly<Record<DesignSignKind, PaperSign | null>> | null;
}

/** What the drawings read of outside the design. */
export type DrawingsPart = 'place' | 'year' | 'company' | 'signs';
