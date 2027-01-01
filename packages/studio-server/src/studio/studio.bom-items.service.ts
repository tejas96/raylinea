import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import type { BomItemsWire, BomItemWrite } from '@raylinea/contracts';
import { BOM_OWN_MAX } from '@raylinea/domain';
import type { Act } from '@raylinea/server/auth/session-context';
import { ContractException } from '@raylinea/server/errors/contract-exception';
import { StudioBomItemsRepository } from './studio.bom-items.repository';

/** The items a company gives every new design, and the names its people typed before. */
@Injectable()
export class StudioBomItemsService {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(StudioBomItemsRepository) private readonly rows: StudioBomItemsRepository) {}

  items(tenantId: string): Promise<BomItemsWire> {
    return this.rows.items(tenantId);
  }

  async set(tenantId: string, write: BomItemWrite, act: Act): Promise<void> {
    if ((await this.rows.set(tenantId, write, act)) === 'full') {
      throw new ContractException(
        'DOMAIN_RULE_VIOLATION',
        `A new design holds ${BOM_OWN_MAX} items at most.`,
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
  }
}
