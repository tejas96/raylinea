import { ForbiddenException, Inject, Injectable, NotFoundException } from '@nestjs/common';
import { type CreateHeaders, type MemberFace, noteContract } from '@raylinea/contracts';
import { isFromOutside, type SubjectKind } from '@raylinea/domain';
import type { Actor } from '../../common/auth/actor';
import { CreationReplies, creationKeyOf } from '../../common/creation-key';
import { CompanyDb, type CompanyTx } from '../../common/db/company-db';
import { memberFaces, memberNames, nextVersion, refuseStale } from '../../common/db/versions';
import { refuse } from '../../common/errors/refuse';
import { Subjects } from '../../common/subjects/subjects';
import { changeNote, lockOwnNote, type NoteRow } from './note.repository';
import { tellOf, writeNote } from './note.writer';

interface Ref {
  readonly kind: SubjectKind;
  readonly id: string;
}

const PEOPLE_SHOWN = 8;
const wireOf = ({ id, text, mentions, version }: NoteRow) => ({
  id,
  text,
  mentions: [...mentions],
  version,
});

/** Words of the team about a record. Somebody from outside neither writes nor reads them. */
@Injectable()
export class NoteService {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(CompanyDb) private readonly db: CompanyDb,
    @Inject(Subjects) private readonly subjects: Subjects,
    @Inject(CreationReplies) private readonly replies: CreationReplies,
  ) {}

  create(
    actor: Actor,
    sent: { readonly subject: Ref; readonly text: string; readonly mentions: readonly string[] },
    headers: CreateHeaders,
  ) {
    const route = noteContract.create;
    const key = creationKeyOf(headers, actor.memberId, route, sent);
    return this.db.write(actor.companyId, async (tx) => {
      const found = await this.subjects.one(tx, actor, sent.subject);
      const people = await this.readersOf(tx, actor, sent.subject);
      if (found === null || people === null) {
        return refuse('SUBJECT_UNKNOWN', 'There is no such record to write about.');
      }
      await refuseBlind(tx, actor.companyId, people, sent.mentions);
      const { label, customerId, leadId, projectId } = found;
      const keyed = await writeNote(
        tx,
        actor,
        {
          subject: { ...sent.subject, label },
          customerId,
          leadId,
          projectId,
          text: sent.text,
          mentions: sent.mentions,
        },
        key,
      );
      return wireOf(this.replies.rowOf(keyed, route, actor.companyId));
    });
  }

  change(
    actor: Actor,
    id: string,
    sent: {
      readonly text: string;
      readonly mentions?: readonly string[];
      readonly version: number;
    },
  ) {
    return this.db.write(actor.companyId, async (tx) => {
      const row = await lockOwnNote(tx, actor.companyId, id, actor.memberId);
      await refuseStale(tx, actor.companyId, row, sent.version);
      const mentions = sent.mentions ?? row.mentions;
      const subject = { kind: row.subjectKind, id: row.subjectId };
      await refuseBlind(
        tx,
        actor.companyId,
        (await this.readersOf(tx, actor, subject)) ?? [],
        mentions.filter((one) => !row.mentions.includes(one)),
      );
      const changed = await changeNote(tx, row, {
        text: sent.text,
        mentions: [...mentions],
        ...nextVersion(row, actor),
      });
      const found = await this.subjects.one(tx, actor, subject);
      await tellOf(tx, actor, changed, 'note.changed', found?.label ?? null, row.mentions);
      return wireOf(changed);
    });
  }

  async remove(actor: Actor, id: string): Promise<void> {
    await this.db.write(actor.companyId, async (tx) => {
      const row = await lockOwnNote(tx, actor.companyId, id, actor.memberId);
      await changeNote(tx, row, { archivedAt: new Date(), ...nextVersion(row, actor) });
      const subject = { kind: row.subjectKind, id: row.subjectId };
      const found = await this.subjects.one(tx, actor, subject);
      await tellOf(tx, actor, row, 'note.removed', found?.label ?? null);
    });
  }

  /** Who sees the record and so can be named, by what was typed of the name. */
  people(actor: Actor, subject: Ref, search = ''): Promise<MemberFace[]> {
    return this.db.read(actor.companyId, async (tx) => {
      const ids = await this.readersOf(tx, actor, subject);
      if (ids === null || (await this.subjects.one(tx, actor, subject)) === null) {
        throw new NotFoundException('There is no such record.');
      }
      const faces = [...(await memberFaces(tx, actor.companyId, ids)).values()];
      const wanted = search.toLowerCase();
      return faces
        .filter(({ id, name }) => id !== actor.memberId && name.toLowerCase().includes(wanted))
        .sort((one, other) => one.name.localeCompare(other.name))
        .slice(0, PEOPLE_SHOWN);
    });
  }

  /** `null`: a record of this kind takes no notes. */
  private async readersOf(
    tx: CompanyTx,
    actor: Actor,
    { kind, id }: Ref,
  ): Promise<readonly string[] | null> {
    if (isFromOutside(actor.role.preset)) {
      throw new ForbiddenException('Notes are for the people of the company.');
    }
    return (await this.subjects.named(kind)?.seenBy?.(tx, actor.companyId, id)) ?? null;
  }
}

async function refuseBlind(
  tx: CompanyTx,
  companyId: string,
  people: readonly string[],
  named: readonly string[],
): Promise<void> {
  const blind = named.find((id) => !people.includes(id));
  if (blind === undefined) return;
  const names = await memberNames(tx, companyId, [blind]);
  refuse('MENTION_BLIND', 'Somebody named here does not see this record.', {
    name: names.get(blind) ?? '',
  });
}
