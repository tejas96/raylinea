import {
  ConflictException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type CreateHeaders,
  type ProposalTemplateRead,
  type ProposalTemplateWrite,
  type TimelineTemplate,
  type TimelineTemplateRead,
  type TrancheSchedulePreview,
  type TrancheSchedulePreviewRequest,
  type TrancheTemplateList,
  type TrancheTemplate as TrancheTemplateWire,
  type TrancheTemplateWrite,
  tenantSettingsContract,
} from '@raylinea/contracts';
import {
  allocationVerdict,
  type BasisPoints,
  basisPointsToPercent,
  type CoverPicture,
  DEFAULT_COVER_PICTURE,
  isProposalSection,
  minorUnits,
  type ProposalSection,
  percentToBasisPoints,
  sameContent,
  sectionsIncluded,
  type TrancheTemplateContent,
  type UiLanguage,
} from '@raylinea/domain';
import {
  minorUnitsToDecimal,
  PREVIEW_CONTRACT_VALUE,
  previewTrancheAmounts,
} from '@raylinea/domain/server';
import type { Act } from '@raylinea/server/auth/session-context';
import { CreationReplies, creationKeyOf } from '@raylinea/server/creation-key';
import { ContractException } from '@raylinea/server/errors/contract-exception';
import { FileDocumentService, FileService } from '@raylinea/server/file';
import { documentDefaultsIn } from './internal/document-defaults';
import { refuseUnlessOwnCoverPhoto } from './internal/own-logo';
import {
  lastSaveWire,
  richTextWire,
  timelineWire,
  trancheLineFromWire,
  trancheTemplateWire,
} from './internal/wire';
import { SettingsService } from './settings.service';
import { SettingsTemplatesRepository } from './settings.templates.repository';
import { SettingsTranchesRepository, type TemplateOutcome } from './settings.tranches.repository';

/**
 * The document templates: the proposal and timeline templates,
 * and the payment-term templates with the one sum rule. The verdict is domain's; a refusal
 * names what is still unplaced, and nothing is written until the lines are whole.
 */
@Injectable()
export class SettingsTemplatesService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(SettingsTemplatesRepository) private readonly scoped: SettingsTemplatesRepository,
    @Inject(SettingsTranchesRepository) private readonly tranches: SettingsTranchesRepository,
    @Inject(SettingsService) private readonly settings: SettingsService,
    @Inject(CreationReplies) private readonly replies: CreationReplies,
    @Inject(FileService) private readonly files: FileService,
    @Inject(FileDocumentService) private readonly documents: FileDocumentService,
  ) {}

  /** Until the tenant saves one, the platform's template in `reader`'s words. */
  async proposalTemplate(tenantId: string, reader: UiLanguage): Promise<ProposalTemplateRead> {
    const [effective, last, picture] = await Promise.all([
      this.settings.effective(tenantId, reader),
      this.scoped.proposalTemplateLastSave(tenantId),
      this.scoped.coverPicture(tenantId),
    ]);
    return this.withPicture(tenantId, {
      ...effective.proposalTemplate.value,
      ...(picture !== null && { coverPicture: picture }),
      changed: lastSaveWire(last),
    });
  }

  /**
   * The picture every new proposal's cover starts with: the one stored, else the
   * platform's first — and, for the company's own photo, a short-lived address to show it by.
   */
  private async withPicture(
    tenantId: string,
    template: Omit<ProposalTemplateRead, 'coverPicture' | 'coverPhotoUrl'> & {
      readonly coverPicture?: CoverPicture;
    },
  ): Promise<ProposalTemplateRead> {
    const coverPicture = template.coverPicture ?? DEFAULT_COVER_PICTURE;
    const photo =
      coverPicture.kind === 'own'
        ? await this.documents.signedDownload(tenantId, coverPicture.fileId, null, Date.now())
        : null;
    return { ...template, coverPicture, coverPhotoUrl: photo?.url ?? null };
  }

  /** The terms stay in whatever the list said: the set is made whole in domain before it lands. */
  async saveProposalTemplate(
    tenantId: string,
    body: ProposalTemplateWrite,
    act: Act,
    reader: UiLanguage,
  ): Promise<ProposalTemplateRead> {
    refuseUnknownSection(body.sectionsIncluded);
    // Terms sent back as the platform's, in the saver's words, stay the platform's: stored as
    // null, they keep reading in each reader's words — a cover edit never freezes them.
    if (body.coverPicture?.kind === 'own') {
      await refuseUnlessOwnCoverPhoto(this.files, tenantId, body.coverPicture.fileId);
    }
    const { terms: platformTerms } = await documentDefaultsIn(reader);
    const ownTerms = sameContent(body.defaultTerms, platformTerms) ? null : body.defaultTerms;
    const saved = await this.scoped.saveProposalTemplate(
      tenantId,
      {
        ...body,
        sectionsIncluded: sectionsIncluded(body.sectionsIncluded),
        defaultTerms: ownTerms,
      },
      act,
    );
    return this.withPicture(tenantId, {
      cover: saved.cover,
      sectionsIncluded: [...saved.sectionsIncluded],
      defaultTerms: richTextWire(saved.defaultTerms ?? platformTerms),
      ...(saved.coverPicture !== undefined && { coverPicture: saved.coverPicture }),
      changed: lastSaveWire(await this.scoped.proposalTemplateLastSave(tenantId)),
    });
  }

  /** Until the tenant saves one, the platform's phases in `reader`'s words. */
  async timelineTemplate(tenantId: string, reader: UiLanguage): Promise<TimelineTemplateRead> {
    const [effective, last] = await Promise.all([
      this.settings.effective(tenantId, reader),
      this.scoped.timelineTemplateLastSave(tenantId),
    ]);
    return { ...effective.timelineTemplate.value, changed: lastSaveWire(last) };
  }

  /** Phases sent back as the platform's, in the saver's words, stay the platform's. */
  async saveTimelineTemplate(
    tenantId: string,
    body: TimelineTemplate,
    act: Act,
    reader: UiLanguage,
  ): Promise<TimelineTemplateRead> {
    const { phases: platformPhases } = await documentDefaultsIn(reader);
    const ownPhases = sameContent(body.phases, platformPhases) ? null : body.phases;
    const saved = await this.scoped.saveTimelineTemplate(tenantId, ownPhases, act);
    return {
      ...timelineWire(saved.phases ?? platformPhases),
      changed: lastSaveWire(await this.scoped.timelineTemplateLastSave(tenantId)),
    };
  }

  async trancheTemplates(tenantId: string): Promise<TrancheTemplateList> {
    const { templates, lastSave } = await this.tranches.trancheTemplates(tenantId);
    return { items: templates.map(trancheTemplateWire), lastSaved: lastSaveWire(lastSave) };
  }

  /**
   * The schedule on the sample contract in the tenant's currency (the server works out
   * every money figure). Writes nothing; refused, as a save is, unless the shares are whole.
   */
  async previewTrancheSchedule(
    tenantId: string,
    body: TrancheSchedulePreviewRequest,
  ): Promise<TrancheSchedulePreview> {
    const shares = wholeShares(body.lines.map((line) => percentToBasisPoints(line.percent)));
    const { currency, minorUnitDigits } = (await this.settings.packOf(tenantId)).formats;
    const contract = minorUnits(PREVIEW_CONTRACT_VALUE * 10 ** minorUnitDigits);
    return {
      currencyCode: currency,
      contract: minorUnitsToDecimal(contract, minorUnitDigits),
      amounts: previewTrancheAmounts(contract, shares).map((amount) =>
        minorUnitsToDecimal(amount, minorUnitDigits),
      ),
    };
  }

  async createTrancheTemplate(
    tenantId: string,
    body: TrancheTemplateWrite,
    headers: CreateHeaders,
    act: Act,
  ): Promise<TrancheTemplateWire> {
    const route = tenantSettingsContract.createTrancheTemplate;
    const key = creationKeyOf(headers, act.actorUserId, route, body);
    const keyed = await this.tranches.createTrancheTemplate(tenantId, wholeContent(body), act, key);
    return trancheTemplateWire(this.replies.rowOf(keyed, route, tenantId));
  }

  async saveTrancheTemplate(
    tenantId: string,
    id: string,
    body: TrancheTemplateWrite,
    act: Act,
  ): Promise<TrancheTemplateWire> {
    return admitted(await this.tranches.saveTrancheTemplate(tenantId, id, wholeContent(body), act));
  }

  async archiveTrancheTemplate(
    tenantId: string,
    id: string,
    act: Act,
  ): Promise<TrancheTemplateWire> {
    return admitted(await this.tranches.archiveTrancheTemplate(tenantId, id, act));
  }

  async restoreTrancheTemplate(
    tenantId: string,
    id: string,
    act: Act,
  ): Promise<TrancheTemplateWire> {
    return admitted(await this.tranches.restoreTrancheTemplate(tenantId, id, act));
  }

  async makeDefaultTrancheTemplate(
    tenantId: string,
    id: string,
    act: Act,
  ): Promise<TrancheTemplateWire> {
    return admitted(await this.tranches.makeDefaultTrancheTemplate(tenantId, id, act));
  }
}

/**
 * The wire takes any text as a section, so an app sends back one it could not read. One this api does
 * not know is refused by its place, never dropped: the company would lose a page it did not switch off.
 */
function refuseUnknownSection(
  sections: readonly string[],
): asserts sections is readonly ProposalSection[] {
  const refused = sections.flatMap((section, index) =>
    isProposalSection(section)
      ? []
      : [{ path: `sectionsIncluded.${index}`, issue: 'a save does not take this section' }],
  );
  if (refused.length === 0) return;
  throw new ContractException(
    'VALIDATION_FAILED',
    'A save does not take this section yet.',
    HttpStatus.BAD_REQUEST,
    refused,
  );
}

/** The lines as domain holds them, admitted only when they total the whole. */
function wholeContent(body: TrancheTemplateWrite): TrancheTemplateContent {
  const lines = body.lines.map(trancheLineFromWire);
  wholeShares(lines.map((line) => line.share));
  return { name: body.name, lines };
}

/** The shares, admitted only when they total the whole; the refusal names what is still unplaced. */
function wholeShares(shares: readonly BasisPoints[]): readonly BasisPoints[] {
  const verdict = allocationVerdict(shares);
  if (verdict.state !== 'met') {
    const remainder = basisPointsToPercent(Math.abs(verdict.remainder));
    throw new ContractException(
      'TRANCHES_NOT_WHOLE',
      verdict.state === 'under'
        ? `${remainder}% is still unallocated.`
        : `${remainder}% over the whole.`,
      HttpStatus.UNPROCESSABLE_ENTITY,
    );
  }
  return shares;
}

/** The template a transition produced, or its refusal as the contract declares it. */
function admitted(result: TemplateOutcome): TrancheTemplateWire {
  switch (result.outcome) {
    case 'done':
      return trancheTemplateWire(result.template);
    case 'not-found':
      throw new NotFoundException('That template is not this company’s.');
    case 'archived':
      throw new ConflictException('That template is archived.');
    case 'is-default':
      throw new ConflictException('Make another template the default first.');
  }
}
