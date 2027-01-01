import {
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { DesignProposal, DesignProposalAnswer } from '@raylinea/contracts';
import {
  type ComponentLine,
  type HouseWanted,
  may,
  NOTHING_WANTED,
  type ProposalDesign,
  wantsAny,
} from '@raylinea/domain';
import { proposalNumberOf } from '@raylinea/domain/server';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { PLAN_LIMITS, type PlanLimits } from '@raylinea/server/plan-limits';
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
    @Inject(PLAN_LIMITS) private readonly plan: PlanLimits,
  ) {}

  /** The proposal a design has, as the design's own screen says it. */
  async of(reader: Reader, dealId: string, designId: string): Promise<DesignProposal> {
    const stand = await this.rows.standOf(reader, dealId, designId);
    if (stand === null) return { mayMake: false, proposal: null };
    const { closed, proposal: found, yearlyKwh, sentVersion, wanted } = stand;
    const mayMake = !closed && may(reader.rights, 'proposals.create_edit_proposals');
    if (found === null) return { mayMake, proposal: null };
    const stands = await this.designs.studio.compared(reader.tenantId, found.designVersionId);
    return {
      mayMake,
      proposal: {
        id: found.id,
        number: found.number === null ? null : proposalNumberOf(found.number),
        status: found.status,
        version: found.version,
        ...stands,
        ...{ yearlyKwh, sentVersion },
        // A design that changed is not the one the version is of.
        ...(mayMake && !stands.changed
          ? await this.pictureable(reader.tenantId, wanted, Date.now())
          : NOTHING_WANTED),
      },
    };
  }

  /** Asked before the design is even counted: a person with no right learns nothing of its state. */
  holdToRight({ rights }: Reader): void {
    if (!may(rights, 'proposals.create_edit_proposals')) {
      throw new ForbiddenException('Your role does not make proposals.');
    }
  }

  /** Whether this person may keep pictures of a design's house, and their company takes files now. */
  mayPicture({ rights, tenantId }: Reader, now: number): Promise<boolean> {
    if (!may(rights, 'proposals.create_edit_proposals')) return Promise.resolve(false);
    return this.plan.takesUploads(tenantId, now);
  }

  /** Opens it, makes it, or fills it again. */
  async make(
    reader: Reader,
    ask: FromDesignAsk,
    { design, partsIn }: DesignSaid,
    act: Act,
  ): Promise<DesignProposalAnswer | 'closed'> {
    this.holdToRight(reader);
    const facts = await this.rows.seedFacts(reader, ask.dealId);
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
      default: {
        const { outcome: answer, proposalId, wanted } = outcome;
        return {
          ...{ answer, proposalId },
          ...(await this.pictureable(reader.tenantId, wanted, act.now)),
        };
      }
    }
  }

  /** The pictures are asked for only where the company may store them: the person pressed for a proposal alone. */
  private async pictureable(tenantId: string, wanted: HouseWanted, now: number) {
    const may = wantsAny(wanted) && (await this.plan.takesUploads(tenantId, now));
    return may ? wanted : NOTHING_WANTED;
  }
}
