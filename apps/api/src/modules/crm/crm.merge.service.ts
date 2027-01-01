import { HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  customerMergeContract,
  type MergeCustomers,
  type Merged,
  type MergePreview,
} from '@raylinea/contracts';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { ContractException, refusalWithFacts } from '@raylinea/server/errors/contract-exception';
import { CrmMergeRepository } from './crm.merge.repository';

const notFound = () => new NotFoundException('No such customer.');

/**
 * Customer merge: the compare read and the one-transaction merge. A customer
 * outside the person's scope or already merged makes the pair unavailable with its reason; a field
 * the two disagree on with no side picked is refused naming each.
 */
@Injectable()
export class CrmMergeService {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(@Inject(CrmMergeRepository) private readonly merges: CrmMergeRepository) {}

  async preview(
    reader: Reader,
    pair: { readonly survivorId: string; readonly loserId: string },
  ): Promise<MergePreview> {
    if (pair.survivorId === pair.loserId) {
      throw new ContractException(
        'VALIDATION_FAILED',
        'Some fields need attention.',
        HttpStatus.BAD_REQUEST,
        [{ path: 'loserId', issue: 'a customer is not merged into itself' }],
      );
    }
    const preview = await this.merges.preview(reader, pair);
    if (preview === null) throw notFound();
    return preview;
  }

  async merge(reader: Reader, input: MergeCustomers, act: Act): Promise<Merged> {
    const outcome = await this.merges.merge(reader, input, act);
    const declared = customerMergeContract.merge.responses;
    switch (outcome.kind) {
      case 'merged':
        return { survivor: outcome.survivor, leadId: outcome.leadId };
      case 'not-found':
        throw notFound();
      case 'needs_picks':
        throw refusalWithFacts(declared[422], HttpStatus.UNPROCESSABLE_ENTITY, {
          code: 'MERGE_CHOICES_MISSING',
          message: 'Choose a side for every field the two records disagree on.',
          facts: { unpicked: [...outcome.unpicked] },
        });
      case 'blocked':
        throw outcome.block === 'out_of_scope'
          ? new ContractException(
              'MERGE_OUT_OF_SCOPE',
              'One of these records is outside what you can see.',
              HttpStatus.CONFLICT,
            )
          : new ContractException(
              'CUSTOMER_ALREADY_MERGED',
              'One of these records was already merged.',
              HttpStatus.CONFLICT,
            );
    }
  }
}
