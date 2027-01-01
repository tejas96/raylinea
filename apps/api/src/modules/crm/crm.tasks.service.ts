import {
  ConflictException,
  HttpStatus,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  type CreateHeaders,
  type CreateTask,
  type MoveTask,
  type Task,
  type TaskAct,
  tasksContract,
} from '@raylinea/contracts';
import { type Reader } from '@raylinea/server/auth/reader';
import type { Act } from '@raylinea/server/auth/session-context';
import { CreationReplies, creationKeyOf } from '@raylinea/server/creation-key';
import { ContractException } from '@raylinea/server/errors/contract-exception';
import { CrmTasksRepository, type TaskActOutcome } from './crm.tasks.repository';

/**
 * Follow-up tasks: added on a lead for its owner or a named person, and
 * done or reopened by whoever holds them. Overdue is the screen's to derive from `dueAt`.
 */
@Injectable()
export class CrmTasksService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md landmine).
  constructor(
    @Inject(CrmTasksRepository) private readonly tasks: CrmTasksRepository,
    @Inject(CreationReplies) private readonly replies: CreationReplies,
  ) {}

  async create(
    reader: Reader,
    leadId: string,
    body: CreateTask,
    headers: CreateHeaders,
    act: Act,
  ): Promise<Task> {
    const route = tasksContract.create;
    const key = creationKeyOf(headers, act.actorUserId, route, { leadId, ...body });
    const input = {
      kind: body.kind,
      dueAt: new Date(body.dueAt),
      title: body.title ?? null,
      assigneeId: body.assigneeId ?? null,
    };
    const outcome = await this.tasks.create(reader, leadId, input, act, key);
    if (outcome.outcome === 'not-found') throw new NotFoundException('No such lead.');
    if (outcome.outcome === 'assignee-unavailable') {
      throw new ContractException(
        'ASSIGNEE_UNAVAILABLE',
        'That person is not an active member of your company.',
        HttpStatus.UNPROCESSABLE_ENTITY,
        [{ path: 'assigneeId', issue: 'an active member of the company' }],
      );
    }
    if (outcome.outcome === 'day-past') {
      throw dueDayPast();
    }
    if (outcome.outcome === 'lead-closed') {
      throw new ContractException(
        'LEAD_CLOSED',
        'This lead is closed. Reopen it to plan more work on it.',
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }
    if (outcome.outcome === 'not-diallable') {
      throw new ContractException(
        'NUMBER_NOT_DIALLABLE',
        'This number is marked wrong or do-not-call, so no call can be set.',
        HttpStatus.UNPROCESSABLE_ENTITY,
        [{ path: 'kind', issue: 'a number someone may dial' }],
      );
    }
    return this.replies.rowOf(outcome, route, reader.tenantId);
  }

  async done(reader: Reader, taskId: string, body: TaskAct, act: Act): Promise<Task> {
    return taskOf(await this.tasks.done(reader, taskId, new Date(body.capturedAt), act));
  }

  async move(reader: Reader, taskId: string, body: MoveTask, act: Act): Promise<Task> {
    return taskOf(await this.tasks.move(reader, taskId, new Date(body.dueAt), act.now));
  }

  async reopen(reader: Reader, taskId: string): Promise<Task> {
    return taskOf(await this.tasks.reopen(reader, taskId));
  }
}

function taskOf(outcome: TaskActOutcome): Task {
  if (outcome.outcome === 'not-found') throw new NotFoundException('No such task.');
  if (outcome.outcome === 'cancelled') {
    throw new ConflictException('A cancelled task is history and cannot change.');
  }
  if (outcome.outcome === 'day-past') {
    throw dueDayPast();
  }
  if (outcome.outcome === 'not-open') {
    throw new ConflictException('Only an open task moves; a done one is reopened first.');
  }
  return outcome.task;
}

/** A due day before today on the company's clock, refused at its field. */
function dueDayPast(): ContractException {
  return new ContractException(
    'VALIDATION_FAILED',
    'A task is due today or later.',
    HttpStatus.BAD_REQUEST,
    [{ path: 'dueAt', issue: 'today or later' }],
  );
}
