import { Injectable } from '@nestjs/common';
import type { EventType, TaskKind } from '@raylinea/domain';
import type { EventActor } from '../../common/auth/actor';
import type { CompanyTx } from '../../common/db/company-db';
import { Registry } from '../../common/registry';
import type { TaskRow } from './task.repository';

export type ToldTask = Extract<EventType, `task.${string}`>;

/** What follows when a to-do that belongs to another part is ticked, moved or due on the page of to-dos. */
export interface TaskKindRule {
  readonly name: Exclude<TaskKind, 'todo'>;
  /**
   * In the transaction of the change, with the row after it. Answers whether the part wrote its own event;
   * if not, the to-do's stands in the history.
   */
  tell(tx: CompanyTx, actor: EventActor, row: TaskRow, type: ToldTask): Promise<boolean>;
}

/** A module registers its kind in `onModuleInit`. */
@Injectable()
export class TaskKinds extends Registry<TaskKindRule> {
  /** Whether another part told it. */
  async tell(tx: CompanyTx, actor: EventActor, row: TaskRow, type: ToldTask): Promise<boolean> {
    return (await this.named(row.kind)?.tell(tx, actor, row, type)) ?? false;
  }
}
