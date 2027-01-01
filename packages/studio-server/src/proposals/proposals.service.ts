import { HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import {
  type CreateHeaders,
  type EditProposal,
  PROPOSAL_ACT_REFUSED,
  PROPOSAL_CHANGED_ELSEWHERE,
  PROPOSAL_LEAD_MOVED,
  type ProposalDetail,
  proposalActRefusedEnvelope,
  proposalConflictEnvelope,
  proposalsContract,
  type StartProposal,
} from '@raylinea/contracts';
import { designMonthsAt, type ProposalActRefusal, type ProposalFieldSet } from '@raylinea/domain';
import { paymentFromTemplate, timelineFromTemplate } from '@raylinea/domain/server';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { CreationReplies, creationKeyOf } from '@raylinea/server/creation-key';
import { ContractException, refusalWithFacts } from '@raylinea/server/errors/contract-exception';
import { minorUnitsOnField } from '@raylinea/server/errors/minor-units-on-field';
import { SettingsService } from '../settings/settings.public';
import { refuseTooManyBrands, seededFieldSet } from './internal/draft-seed';
import { amountsTyped, fieldSetWithEdit } from './internal/field-set-wire';
import { proposalRightsOf } from './internal/proposal-rights';
import { type AssemblyContext, ProposalsAssembler } from './proposals.assembler.service';
import { ProposalsEnergyService } from './proposals.energy.service';
import { ProposalsReadRepository } from './proposals.read.repository';
import {
  type CommitOutcome,
  type DraftChange,
  type DraftFigures,
  ProposalsRepository,
} from './proposals.repository';

/** A refusal the status machine or the deal's state gave, as the route declares it. */
export function refusedAct(refusal: ProposalActRefusal): ContractException {
  return refusalWithFacts(proposalActRefusedEnvelope, HttpStatus.UNPROCESSABLE_ENTITY, {
    code: PROPOSAL_ACT_REFUSED,
    message: 'The proposal cannot do that from where it stands.',
    facts: { refusal },
  });
}

/** A commit the draft could not take: the typed value stays, nothing was overwritten. */
export function conflictOf(
  outcome: Extract<CommitOutcome, { outcome: 'stale' | 'deal-moved' }>,
): ContractException {
  const moved = outcome.outcome === 'deal-moved';
  return refusalWithFacts(proposalConflictEnvelope, HttpStatus.CONFLICT, {
    code: moved ? PROPOSAL_LEAD_MOVED : PROPOSAL_CHANGED_ELSEWHERE,
    message: moved
      ? 'This lead moved to someone else.'
      : 'Changed on another device. Reload to see it.',
    facts: {
      revision: outcome.revision,
      movedTo: moved ? outcome.movedTo : null,
    },
  });
}

/**
 * A proposal's draft: started on a deal, read whole, and saved
 * step by step on the revision each step was typed on. Every figure it answers is domain's, worked
 * out on the server.
 */
@Injectable()
export class ProposalsService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(ProposalsRepository) private readonly drafts: ProposalsRepository,
    @Inject(ProposalsReadRepository) private readonly reads: ProposalsReadRepository,
    @Inject(ProposalsAssembler) private readonly assembler: ProposalsAssembler,
    @Inject(ProposalsEnergyService) private readonly energy: ProposalsEnergyService,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(CreationReplies) private readonly replies: CreationReplies,
  ) {}

  /** One proposal's whole read; 404 where its deal is not the reader's to see. */
  async detail(reader: Reader, proposalId: string): Promise<ProposalDetail> {
    const pack = await this.settings.packOf(reader.tenantId);
    const facts = await this.reads.facts(reader, proposalId, pack.formats);
    if (facts === null) throw new NotFoundException('No such proposal.');
    return this.assembler.detail(reader, facts);
  }

  /** Starts a proposal on the deal, or opens its one draft again. */
  async start(
    reader: Reader,
    dealId: string,
    body: StartProposal,
    headers: CreateHeaders,
    act: Act,
  ): Promise<{ readonly created: boolean; readonly proposal: ProposalDetail }> {
    const route = proposalsContract.start;
    // The stored fingerprint covers the name `leadId`: a retry may cross a release, so it stays.
    const key = creationKeyOf(headers, act.actorUserId, route, { leadId: dealId, ...body });
    // The draft is filled in the document's language: the customer's, else the company's.
    const outcome = await this.drafts.start(reader, dealId, body, key, act, async (deal) =>
      seededFieldSet(
        await this.assembler.contextFor(reader.tenantId, deal.preferredLanguage, null),
        deal.segment,
      ),
    );
    switch (outcome.outcome) {
      case 'not-found':
        throw new NotFoundException('No such lead.');
      case 'copy-not-found':
        throw new NotFoundException('No such proposal to copy.');
      case 'refused':
        throw refusedAct(outcome.refusal);
      case 'resumed':
        return { created: false, proposal: await this.detail(reader, outcome.proposalId) };
      default: {
        const made = this.replies.rowOf(
          outcome.outcome === 'key-reused'
            ? outcome
            : { outcome: outcome.outcome, row: outcome.proposalId },
          route,
          reader.tenantId,
        );
        return { created: true, proposal: await this.detail(reader, made) };
      }
    }
  }

  /** One commit: the steps and deal facts sent, on the revision they were typed on. */
  async edit(
    reader: Reader,
    proposalId: string,
    body: EditProposal,
    act: Act,
  ): Promise<ProposalDetail> {
    const context = await this.assembler.contextFor(reader.tenantId, null, null);
    const figures = this.figuresFor(context);
    const wire = {
      minorUnitDigits: figures.money.minorUnitDigits,
      seesCost: proposalRightsOf(reader.rights).seesCost,
    };
    const { fields } = body;
    if (fields !== undefined) {
      for (const [path, amount] of amountsTyped(fields)) {
        minorUnitsOnField(amount, wire.minorUnitDigits, path);
      }
      refuseTooManyBrands(fields.components);
    }
    const bill = body.deal?.monthlyBill;
    if (bill != null) minorUnitsOnField(bill, wire.minorUnitDigits, 'deal.monthlyBill');
    const change: DraftChange = {
      ...(fields === undefined
        ? {}
        : { fields: (stored: ProposalFieldSet) => fieldSetWithEdit(stored, fields, wire) }),
      ...(body.deal === undefined ? {} : { deal: body.deal }),
      ...(body.quickMode === undefined ? {} : { quickMode: body.quickMode }),
      ...(body.houseCover === undefined ? {} : { houseCover: body.houseCover }),
      ...(body.house3d === undefined ? {} : { house3d: body.house3d }),
    };
    return this.committed(reader, proposalId, body.revision, change, body.capturedAt, act, figures);
  }

  /**
   * Step 4's fill: the yield for the site's point from the source of record,
   * or the built-in estimate when it does not answer; `reset` also drops the person's own figures.
   */
  async fillEnergy(
    reader: Reader,
    proposalId: string,
    body: {
      readonly revision: number;
      readonly mode: 'fill' | 'reset';
      readonly capturedAt: string;
    },
    act: Act,
  ): Promise<ProposalDetail> {
    const context = await this.assembler.contextFor(reader.tenantId, null, null);
    const facts = await this.reads.facts(reader, proposalId, context.pack.formats);
    if (facts === null) throw new NotFoundException('No such proposal.');
    const site = facts.deal.deal.area;
    const filled = site === null ? null : await this.energy.yieldFor(context.pack, site);
    const { design, fieldSet } = facts.proposal;
    // The design's own months need no estimate of the place: *Reset* goes back to them.
    const designed = designMonthsAt(design, fieldSet.system.capacityKw) !== null;
    if (filled === null && !(designed && body.mode === 'reset')) {
      throw new ContractException(
        'DOMAIN_RULE_VIOLATION',
        site === null
          ? 'Pick where the system goes first: the estimate is for that place.'
          : 'No estimate is held for that place.',
        HttpStatus.UNPROCESSABLE_ENTITY,
        [{ path: 'deal.area', issue: site === null ? 'missing' : 'no_estimate' }],
      );
    }
    const change: DraftChange = {
      fields: (stored) => ({
        ...stored,
        performance: {
          ...stored.performance,
          ...filled,
          ...(body.mode === 'reset' ? { editedMonthlyKwh: null, editedAtCapacityKw: null } : {}),
        },
      }),
    };
    const figures = this.figuresFor(context);
    return this.committed(reader, proposalId, body.revision, change, body.capturedAt, act, figures);
  }

  /** *Reset*: the timeline or the payment plan takes the company's template in force again. */
  async resetStep(
    reader: Reader,
    proposalId: string,
    body: {
      readonly revision: number;
      readonly step: 'timeline' | 'payment';
      readonly capturedAt: string;
    },
    act: Act,
  ): Promise<ProposalDetail> {
    const pack = await this.settings.packOf(reader.tenantId);
    const facts = await this.reads.facts(reader, proposalId, pack.formats);
    if (facts === null) throw new NotFoundException('No such proposal.');
    // The template is read in the document's language, as it was when the draft was filled.
    const context = await this.assembler.contextFor(
      reader.tenantId,
      facts.deal.preferredLanguage,
      facts.owner,
    );
    const { inForce } = context.settings;
    const change: DraftChange = {
      fields: (stored) =>
        body.step === 'timeline'
          ? { ...stored, timeline: timelineFromTemplate(inForce.timelineTemplate.value.phases) }
          : { ...stored, payment: paymentFromTemplate(inForce.defaultTrancheTemplate.value) },
    };
    const figures = this.figuresFor(context);
    return this.committed(reader, proposalId, body.revision, change, body.capturedAt, act, figures);
  }

  /** Discards a draft never generated; a generated proposal is withdrawn instead. */
  async discard(reader: Reader, proposalId: string): Promise<void> {
    const outcome = await this.drafts.discard(reader, proposalId);
    if (outcome === 'not-found') throw new NotFoundException('No such proposal.');
    if (outcome === 'already-generated') throw refusedAct('already_generated');
  }

  private async committed(
    reader: Reader,
    proposalId: string,
    revision: number,
    change: DraftChange,
    capturedAt: string,
    act: Act,
    figures: DraftFigures,
  ): Promise<ProposalDetail> {
    const outcome = await this.drafts.commit(
      reader,
      proposalId,
      revision,
      change,
      new Date(capturedAt),
      act,
      figures,
    );
    if (outcome.outcome === 'not-found') throw new NotFoundException('No such proposal.');
    if (outcome.outcome === 'stale' || outcome.outcome === 'deal-moved') throw conflictOf(outcome);
    return this.detail(reader, proposalId);
  }

  /** The server's own figures for a field set on its deal — what a commit stores beside it. */
  private figuresFor(context: AssemblyContext): DraftFigures {
    const { formats } = context.pack;
    return {
      money: { currencyCode: formats.currency, minorUnitDigits: formats.minorUnitDigits },
      formats,
      figuresOf: (stands, deal) => this.assembler.figures(context, stands, deal),
    };
  }
}
