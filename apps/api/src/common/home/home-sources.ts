import { Injectable } from '@nestjs/common';
import type { Home, HomeCounts, HomeLine } from '@raylinea/contracts';
import type { HomeStep, Page } from '@raylinea/domain';
import type { Actor } from '../auth/actor';
import type { CompanyTx } from '../db/company-db';
import { Registry } from '../registry';

/** One step of a company's first days. It is done once the data says so, never by a tick. */
export interface HomeStepSource {
  readonly name: HomeStep;
  /** Whether this person can take it. A step of somebody else's is not shown. */
  isFor(actor: Actor): boolean;
  isDone(tx: CompanyTx, actor: Actor): Promise<boolean>;
}

/** What one part of the product has for a person to do today. */
export interface HomeLineSource {
  readonly name: string;
  /** The first `limit` lines of each group, the longest late first, and how many there are in all; a group that it has nothing for is left out. */
  read(
    tx: CompanyTx,
    actor: Actor,
    limit: number,
  ): Promise<{ readonly lines: readonly HomeLine[]; readonly counts: Partial<HomeCounts> }>;
}

/** How much waits behind a page's line in the menu. */
export interface WaitingSource {
  readonly name: Page;
  read(tx: CompanyTx, actor: Actor): Promise<{ readonly count: number; readonly isLate: boolean }>;
}

/** How a person came into the company, for the first line they read here. */
export interface WelcomeSource {
  readonly name: string;
  read(tx: CompanyTx, actor: Actor): Promise<Home['welcome']>;
}

/** The lists of the first page. A module registers its entries in `onModuleInit`. */
@Injectable()
export class HomeSteps extends Registry<HomeStepSource> {}
@Injectable()
export class HomeLines extends Registry<HomeLineSource> {}
@Injectable()
export class WaitingCounts extends Registry<WaitingSource> {}
@Injectable()
export class Welcomes extends Registry<WelcomeSource> {}
