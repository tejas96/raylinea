import type {
  BrandingRead,
  BrandingSave,
  BusinessProfileRead,
  BusinessProfileWrite,
  CollectionsSettings,
  CollectionsSettingsWrite,
  EffectiveSettings,
  ProposalTemplateRead,
  ProposalTemplateSave,
  TaxRegistrations,
  TimelineTemplate,
  TimelineTemplateRead,
  TrancheSchedulePreview,
  TrancheSchedulePreviewRequest,
  TrancheTemplate,
  TrancheTemplateList,
  TrancheTemplateWrite,
  UiLanguage,
} from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { createCreationKeys } from '../client/creation-key';
import { bodyAt, normalizeClientError, toApiError } from '../errors/errors';

/** Who the company is, as the head of its papers says it. */
export type CompanyOnPaper = Pick<
  EffectiveSettings['companyIdentity']['value'],
  'companyName' | 'address' | 'city' | 'postalCode' | 'logoFileId'
>;

/** A company's settings. But for `onPaper`, the api answers only a person who manages them. */
export interface SettingsRepository {
  /** Every member reads it. */
  onPaper(signal?: AbortSignal): Promise<CompanyOnPaper>;
  businessProfile(signal?: AbortSignal): Promise<BusinessProfileRead>;
  /** Replaces the profile whole: send what was read, changed where the person answered. */
  saveBusinessProfile(profile: BusinessProfileWrite): Promise<BusinessProfileRead>;
  taxRegistrations(signal?: AbortSignal): Promise<TaxRegistrations>;
  /** Replaces the list whole; the api refuses it whole when one entry is malformed. */
  saveTaxRegistrations(registrations: TaxRegistrations): Promise<TaxRegistrations>;
  /** Branding as its page reads it: the logo beside it and who saved it last. */
  branding(signal?: AbortSignal): Promise<BrandingRead>;
  /** The colour, the letterhead and the logo as one write; the colour is never refused. */
  saveBranding(branding: BrandingSave): Promise<BrandingRead>;
  /** The document defaults and who saved them last; the platform's where unset. */
  proposalTemplate(reader: UiLanguage, signal?: AbortSignal): Promise<ProposalTemplateRead>;
  /** Replaces the document defaults whole; the terms always stay in the section set. */
  saveProposalTemplate(template: ProposalTemplateSave): Promise<ProposalTemplateRead>;
  /** The project phases in order and who saved them last; the platform's where unset. */
  timelineTemplate(reader: UiLanguage, signal?: AbortSignal): Promise<TimelineTemplateRead>;
  /** Replaces the phases whole, in the order sent. */
  saveTimelineTemplate(timeline: TimelineTemplate): Promise<TimelineTemplateRead>;
  /** Every payment-term template and who saved one last. */
  trancheTemplates(signal?: AbortSignal): Promise<TrancheTemplateList>;
  /** A new template; a retry of the same input carries the same key, so one is made. */
  createTrancheTemplate(template: TrancheTemplateWrite): Promise<TrancheTemplate>;
  saveTrancheTemplate(id: string, template: TrancheTemplateWrite): Promise<TrancheTemplate>;
  /** One of the three acts on a template: each answers the template as it now stands. */
  actOnTrancheTemplate(id: string, act: TrancheTemplateAct): Promise<TrancheTemplate>;
  /** How customers pay the company: its UPI ID, the name shown, its bank. */
  collections(signal?: AbortSignal): Promise<CollectionsSettings>;
  /** The UPI ID and the name shown; the api refuses an ID that does not read as name@bank. */
  saveCollections(write: CollectionsSettingsWrite): Promise<CollectionsSettings>;
  /** The schedule on the sample contract, worked out by the api. */
  previewTrancheSchedule(
    request: TrancheSchedulePreviewRequest,
    signal?: AbortSignal,
  ): Promise<TrancheSchedulePreview>;
}

/** A template's acts besides its save; the screen tells which one is out by this list. */
export const TRANCHE_TEMPLATE_ACTS = ['archive', 'restore', 'make-default'] as const;
export type TrancheTemplateAct = (typeof TRANCHE_TEMPLATE_ACTS)[number];

/** The types are INFERRED from the contract, never a hand-written copy of the response. */
export function createSettingsRepository(api: ApiClient): SettingsRepository {
  const creationKeys = createCreationKeys();
  const acts = {
    archive: api.tenantSettings.archiveTrancheTemplate,
    restore: api.tenantSettings.restoreTrancheTemplate,
    'make-default': api.tenantSettings.makeDefaultTrancheTemplate,
  } satisfies Record<TrancheTemplateAct, unknown>;
  return {
    async onPaper(signal) {
      try {
        const res = await api.tenantSettings.effective({ fetchOptions: { signal } });
        if (res.status !== 200) throw toApiError(res);
        const { companyName, address, city, postalCode, logoFileId } =
          res.body.companyIdentity.value;
        return { companyName, address, city, postalCode, logoFileId };
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async businessProfile(signal) {
      try {
        const res = await api.tenantSettings.businessProfile({ fetchOptions: { signal } });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async saveBusinessProfile(profile) {
      try {
        const res = await api.tenantSettings.saveBusinessProfile({ body: profile });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async taxRegistrations(signal) {
      try {
        const res = await api.tenantSettings.taxRegistrations({ fetchOptions: { signal } });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async saveTaxRegistrations(registrations) {
      try {
        const res = await api.tenantSettings.saveTaxRegistrations({ body: registrations });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async branding(signal) {
      try {
        const res = await api.tenantSettings.branding({ fetchOptions: { signal } });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async saveBranding(branding) {
      try {
        const res = await api.tenantSettings.saveBranding({ body: branding });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async proposalTemplate(reader, signal) {
      try {
        const res = await api.tenantSettings.proposalTemplate({
          query: { reader },
          fetchOptions: { signal },
        });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async saveProposalTemplate(template) {
      try {
        const res = await api.tenantSettings.saveProposalTemplate({ body: template });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async timelineTemplate(reader, signal) {
      try {
        const res = await api.tenantSettings.timelineTemplate({
          query: { reader },
          fetchOptions: { signal },
        });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    async saveTimelineTemplate(timeline) {
      try {
        const res = await api.tenantSettings.saveTimelineTemplate({ body: timeline });
        if (res.status !== 200) throw toApiError(res);
        return res.body;
      } catch (error) {
        throw normalizeClientError(error);
      }
    },
    collections: (signal) =>
      bodyAt(() => api.tenantSettings.collections({ fetchOptions: { signal } }), 200),
    saveCollections: (write) =>
      bodyAt(() => api.tenantSettings.saveCollections({ body: write }), 200),
    trancheTemplates: (signal) =>
      bodyAt(() => api.tenantSettings.trancheTemplates({ fetchOptions: { signal } }), 200),
    async createTrancheTemplate(template) {
      const headers = creationKeys.headersFor(template);
      const made = await bodyAt(
        () => api.tenantSettings.createTrancheTemplate({ body: template, headers }),
        201,
      );
      creationKeys.settle();
      return made;
    },
    saveTrancheTemplate: (id, template) =>
      bodyAt(() => api.tenantSettings.saveTrancheTemplate({ params: { id }, body: template }), 200),
    actOnTrancheTemplate: (id, act) => bodyAt(() => acts[act]({ params: { id } }), 200),
    previewTrancheSchedule: (request, signal) =>
      bodyAt(
        () =>
          api.tenantSettings.previewTrancheSchedule({ body: request, fetchOptions: { signal } }),
        200,
      ),
  };
}
