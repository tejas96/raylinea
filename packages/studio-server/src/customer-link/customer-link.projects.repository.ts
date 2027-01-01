import { Injectable } from '@nestjs/common';
import type { CustomerPage, FileDownload } from '@raylinea/contracts';
import type { DbTransaction } from '@raylinea/db/studio';
import type { ProjectStage, UiLanguage } from '@raylinea/domain';

/** What a link reads of the project its deal became, to know its phase and whom to name. */
export interface ProjectPhaseFacts {
  readonly projectId: string;
  readonly stage: ProjectStage;
  readonly cancelledAt: Date | null;
  readonly handedOverAt: Date | null;
  readonly managerId: string;
}

/** The progress page's facts, and the solar file's, as the wire declares them. */
export type LinkProgress = NonNullable<CustomerPage['progress']>;
export type LinkHandover = NonNullable<CustomerPage['handover']>;

/**
 * What the customer's link asks of the projects module once a deal is won:
 * the phase facts, the progress page, the solar file, and one of its files — each the
 * project's own published facts, never an internal note.
 */
export interface CustomerProjects {
  phaseFactsOf(
    tx: DbTransaction,
    tenantId: string,
    dealId: string,
  ): Promise<ProjectPhaseFacts | null>;
  /** In `language` — the page's own. */
  progressOf(tenantId: string, dealId: string, language: UiLanguage): Promise<LinkProgress | null>;
  solarFileOf(tenantId: string, dealId: string): Promise<LinkHandover | null>;
  /** Only a file the customer's page lists; `null` for any other. */
  customerFile(tenantId: string, dealId: string, fileId: string): Promise<FileDownload | null>;
}

/**
 * Who answers for a won deal: the projects module's customer service,
 * which registers itself here when it starts, so this module imports nothing of projects — the
 * project reads a link's acceptance proof, and the link reads a project's progress. Until one is
 * bound a link knows no project: every deal reads as still in its proposal phase.
 */
@Injectable()
export class CustomerProjectsRegistry {
  private projects: CustomerProjects | null = null;

  register(projects: CustomerProjects): void {
    this.projects = projects;
  }

  async phaseFactsOf(
    tx: DbTransaction,
    tenantId: string,
    dealId: string,
  ): Promise<ProjectPhaseFacts | null> {
    return (await this.projects?.phaseFactsOf(tx, tenantId, dealId)) ?? null;
  }

  async progressOf(
    tenantId: string,
    dealId: string,
    language: UiLanguage,
  ): Promise<LinkProgress | null> {
    return (await this.projects?.progressOf(tenantId, dealId, language)) ?? null;
  }

  async solarFileOf(tenantId: string, dealId: string): Promise<LinkHandover | null> {
    return (await this.projects?.solarFileOf(tenantId, dealId)) ?? null;
  }

  async customerFile(
    tenantId: string,
    dealId: string,
    fileId: string,
  ): Promise<FileDownload | null> {
    return (await this.projects?.customerFile(tenantId, dealId, fileId)) ?? null;
  }
}
