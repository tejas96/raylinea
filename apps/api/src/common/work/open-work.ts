import { Injectable } from '@nestjs/common';
import type { EventActor } from '../auth/actor';
import type { CompanyTx } from '../db/company-db';
import { Registry } from '../registry';

/** One kind of open work that stands on a person's name: to-dos, leads, jobs. */
export interface WorkKind {
  readonly name: string;
  count(tx: CompanyTx, companyId: string, memberId: string): Promise<number>;
  /** Gives all of it to another member, with an event for each. */
  handOver(tx: CompanyTx, actor: EventActor, fromId: string, toId: string): Promise<void>;
}

/** What is asked when a person leaves. A module registers its kind in `onModuleInit`. */
@Injectable()
export class OpenWork extends Registry<WorkKind> {}
