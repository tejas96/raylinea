import { Injectable } from '@nestjs/common';
import type { DesignSizeWire } from '@raylinea/contracts';

/** A design as it is saved now, beside a version of it. */
export interface DesignCompared {
  /** It is no longer as it was in that version. */
  readonly changed: boolean;
  /** The save that was compared. */
  readonly saved: number;
}

/** What a proposal asks of the studio about the design it stands on. */
export interface ProposalDesigns {
  compared(tenantId: string, designVersionId: string): Promise<DesignCompared>;
  /** How big each design is; `null` with no panels. One whose drawing cannot be read is left out. */
  sizes(
    tenantId: string,
    designIds: readonly string[],
  ): Promise<ReadonlyMap<string, DesignSizeWire | null>>;
}

/**
 * Who knows a design: the studio registers itself when it starts, so this module asks without importing it — the
 * studio makes proposals, and the two would otherwise each need the other.
 */
@Injectable()
export class ProposalDesignsRegistry {
  private designs: ProposalDesigns | null = null;

  register(designs: ProposalDesigns): void {
    this.designs = designs;
  }

  /** The studio, for a question about a design that there is. */
  get studio(): ProposalDesigns {
    if (this.designs === null) throw new Error('there is a design, and no studio is registered');
    return this.designs;
  }
}
