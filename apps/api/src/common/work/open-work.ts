import { Injectable } from '@nestjs/common';
import type { WorkKindName } from '@raylinea/domain';
import type { EventActor } from '../auth/actor';
import type { CompanyTx } from '../db/company-db';
import { Registry } from '../registry';

/** One kind of open work that stands on a person's name: to-dos, leads, jobs. */
export interface WorkKind {
  readonly name: WorkKindName;
  count(tx: CompanyTx, companyId: string, memberId: string): Promise<number>;
  /**
   * Gives all of it to another member, with an event for each in its history, and answers how many. The
   * bell tells of them once (`team.workHandedOver`), so these events carry the fact `isHandedOver`.
   */
  handOver(tx: CompanyTx, actor: EventActor, fromId: string, toId: string): Promise<number>;
}

/** What is asked when a person leaves. A module registers its kind in `onModuleInit`. */
@Injectable()
export class OpenWork extends Registry<WorkKind> {}
