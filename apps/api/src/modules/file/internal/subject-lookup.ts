import type { FileSubjectKind } from '@raylinea/domain';

/**
 * Whether a subject a file is declared against exists in the caller's company. One answer per
 * kind, and a kind with rules but no lookup does not compile. A kind owned by another module is
 * answered through that module's `.public.ts` when its slice enrols it.
 */
export type SubjectLookup = (tenantId: string, subjectRef: string) => Promise<boolean>;

/** The company itself: only ever the caller's own. The wire takes a uuid in either case. */
const isTheCompany: SubjectLookup = async (tenantId, subjectRef) =>
  subjectRef.toLowerCase() === tenantId.toLowerCase();

export const SUBJECT_LOOKUPS: Readonly<Record<FileSubjectKind, SubjectLookup>> = {
  tenant: isTheCompany,
  /** The company's catalog is the company's own: its ref is the company's id. */
  catalog: isTheCompany,
  /**
   * A person's own photo: the rule refuses every id but the caller's before this runs
   * (`FileService.declare`), and the session guard already admitted the caller to this company.
   */
  user_account: async () => true,
  /** A lead spreadsheet is stored before its import exists: its ref is the company's id. */
  lead_import: isTheCompany,
  /**
   * A lead's and a project's papers, and a payment's photo: their own module has already answered
   * (`FileSubjectRepository`) that the record is in this company and in the caller's reach, before
   * this runs.
   */
  lead: async () => true,
  project: async () => true,
  project_payment: async () => true,
  /**
   * A version's PDF is made by the platform and never declared by a person: no upload
   * names a version, so none is found. Its link comes from the version's own route.
   */
  proposal_version: async () => false,
  /** A design's picture files: the studio has already answered that the design is in reach. */
  design: async () => true,
};
