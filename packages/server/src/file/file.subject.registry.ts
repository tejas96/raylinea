import { Injectable } from '@nestjs/common';
import type { FileSubjectKind, SubjectAnswer, SubjectKind } from '@raylinea/domain';
import type { Reader } from '../auth/reader';
import { isFileSubjectKind, isTheCaller, ruleOf } from './internal/subject-kind';

/** The person a `subject` kind's own module judges. */
export interface SubjectPerson extends Pick<Reader, 'roles' | 'rights'> {
  readonly userId: string;
}

/** One module's answer: may this person store or read a file against this record of theirs. */
export type SubjectJudge = (
  tenantId: string,
  subjectRef: string,
  person: SubjectPerson,
  act: 'upload' | 'read',
  /** The stored file a read is for; `null` for an upload, which has none yet. */
  fileId: string | null,
) => Promise<boolean>;

/** What one module's own list calls a stored file; `null` where the module does not list it. */
export type FileNamer = (
  tenantId: string,
  subjectRef: string,
  fileId: string,
) => Promise<string | null>;

/**
 * Who answers for a `subject` kind's files (ruling 2026-11-10): the module that
 * owns the record registers its judge when it starts, so this module asks without importing it —
 * the CRM for a lead, projects for a project and for a lead read through the project won from it.
 * Any judge saying yes is a yes; a kind no module judges answers no.
 */
@Injectable()
export class FileSubjectRegistry {
  private readonly judges = new Map<FileSubjectKind, SubjectJudge[]>();
  private readonly namers = new Map<FileSubjectKind, FileNamer[]>();

  register(kind: FileSubjectKind, judge: SubjectJudge): void {
    this.judges.set(kind, [...(this.judges.get(kind) ?? []), judge]);
  }

  /** A kind's files are named by the modules that list them, asked in the order they registered. */
  registerNamer(kind: FileSubjectKind, namer: FileNamer): void {
    this.namers.set(kind, [...(this.namers.get(kind) ?? []), namer]);
  }

  /** What a person called the file where it is listed; `null` where nothing lists it. */
  async nameOf(
    tenantId: string,
    kind: FileSubjectKind,
    subjectRef: string,
    fileId: string,
  ): Promise<string | null> {
    for (const namer of this.namers.get(kind) ?? []) {
      const name = await namer(tenantId, subjectRef, fileId);
      if (name !== null) return name;
    }
    return null;
  }

  async allows(
    tenantId: string,
    kind: FileSubjectKind,
    subjectRef: string,
    person: SubjectPerson,
    act: 'upload' | 'read',
    fileId: string | null,
  ): Promise<boolean> {
    for (const judge of this.judges.get(kind) ?? []) {
      if (await judge(tenantId, subjectRef, person, act, fileId)) return true;
    }
    return false;
  }

  /**
   * What the file rules need to know of the subject: whether it is the caller, and — for a kind its
   * own module judges — whether that module lets this person do the act on it.
   */
  async answerFor(
    { tenantId, actorId: userId, roles, rights }: Reader,
    kind: SubjectKind,
    subjectRef: string,
    act: 'upload' | 'read',
    fileId: string | null,
  ): Promise<SubjectAnswer> {
    const isCaller = isTheCaller(subjectRef, userId);
    if (!isFileSubjectKind(kind)) return { isCaller, allows: false };
    const rule = ruleOf(kind);
    const judged = act === 'upload' ? rule.upload === 'subject' : rule.read === 'subject';
    const person = { userId, roles, rights };
    return {
      isCaller,
      allows: judged && (await this.allows(tenantId, kind, subjectRef, person, act, fileId)),
    };
  }
}
