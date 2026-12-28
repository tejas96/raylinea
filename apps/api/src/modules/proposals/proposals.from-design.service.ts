import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { DesignProposal, DesignProposalAnswer } from '@raylinea/contracts';
import { type ComponentLine, can, type ProposalDesign } from '@raylinea/domain';
import { proposalNumberOf } from '@raylinea/domain/server';
import type { Act } from '../../common/auth/session-context';
import type { LeadReader } from '../crm/crm.public';
import { priceWaitsOf, saleOf, takenWire } from './internal/design-taken-wire';
import { seededFieldSet } from './internal/draft-seed';
import { ProposalsAssembler } from './proposals.assembler.service';
import { ProposalDesignsRegistry } from './proposals.designs.registry';
import {
  type FromDesignAsk,
  ProposalsFromDesignRepository,
} from './proposals.from-design.repository';

/** What the studio knows of its design; the parts take their words in the language the document is in. */
export interface DesignSaid {
  readonly design: Omit<ProposalDesign, 'version'>;
  readonly partsIn: (words: {
    readonly warrantyOf: (years: number) => string;
  }) => readonly ComponentLine[];
}

/**
 * A proposal made from a design. The studio says what the design is; this module keeps the proposal, and says
 * what of it a person typed and what the design gave.
 */
@Injectable()
export class ProposalsFromDesignService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(ProposalsFromDesignRepository) private readonly rows: ProposalsFromDesignRepository,
    @Inject(ProposalsAssembler) private readonly assembler: ProposalsAssembler,
    @Inject(ProposalDesignsRegistry) private readonly designs: ProposalDesignsRegistry,
  ) {}

  /** The proposal a design has, as the design's own screen says it. */
  async of(reader: LeadReader, leadId: string, designId: string): Promise<DesignProposal> {
    const stand = await this.rows.standOf(reader, leadId, designId);
    if (stand === null) return { mayMake: false, proposal: null };
    const { closed, proposal: found, sentVersion } = stand;
    return {
      mayMake: !closed && can(reader.roles, 'proposals.create_edit_proposals'),
      proposal: found && {
        id: found.id,
        number: found.number === null ? null : proposalNumberOf(found.number),
        status: found.status,
        version: found.version,
        ...(await this.designs.compared(reader.tenantId, found.designVersionId)),
        sentVersion,
      },
    };
  }

  /** Asked before the design is even counted: a person with no right learns nothing of its state. */
  holdToRight({ roles }: LeadReader): void {
    if (!can(roles, 'proposals.create_edit_proposals')) {
      throw new ForbiddenException('Your role does not make proposals.');
    }
  }

  /** Opens it, makes it, or fills it again. */
  async make(
    reader: LeadReader,
    ask: FromDesignAsk,
    { design, partsIn }: DesignSaid,
    act: Act,
  ): Promise<DesignProposalAnswer | 'closed'> {
    this.holdToRight(reader);
    const facts = await this.rows.seedFacts(reader, ask.leadId);
    if (facts === null) throw new NotFoundException('No such design.');
    const context = await this.assembler.contextFor(reader.tenantId, facts.preferredLanguage, null);
    const { words } = context;
    const sale = saleOf(context);
    const parts = partsIn({ warrantyOf: words.warranty });
    const outcome = await this.rows.make(
      reader,
      ask,
      {
        seed: seededFieldSet(context, facts.segment),
        formats: context.pack.formats,
        fillOf: (version) => ({ design: { ...design, version }, parts, ...sale }),
        payableOf: (stands, deal) => this.assembler.figures(context, stands, deal).payable,
      },
      act,
    );
    switch (outcome.outcome) {
      case 'not-found':
        throw new NotFoundException('No such proposal on this design.');
      case 'closed':
        return 'closed';
      case 'design-moved':
        throw new ConflictException('The design was saved after it was counted.');
      case 'stale':
        throw new ConflictException('The proposal was changed after it was compared.');
      case 'asks': {
        const { proposalId, revision, from, before, after, stays } = outcome;
        return {
          ...{ answer: 'asks', proposalId, revision, from, stays: { ...stays } },
          before: takenWire(before, words, sale.minorUnitDigits),
          after: takenWire(after, words, sale.minorUnitDigits),
          priceWaits: priceWaitsOf(outcome.design),
        };
      }
      default:
        return { answer: outcome.outcome, proposalId: outcome.proposalId };
    }
  }
}
