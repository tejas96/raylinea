import type { SubjectKind } from '@raylinea/domain';
import type { EventActor } from '../../common/auth/actor';
import type { CreationKey, Keyed } from '../../common/creation-key';
import type { CompanyTx } from '../../common/db/company-db';
import { firstVersion } from '../../common/db/versions';
import { recordEvent } from '../../common/events/event.repository';
import { addNote, type NoteRow } from './note.repository';

export interface NewNote {
  readonly subject: { readonly kind: SubjectKind; readonly id: string; readonly label?: string };
  readonly customerId?: string | null;
  readonly leadId?: string | null;
  readonly projectId?: string | null;
  readonly text: string;
  readonly mentions?: readonly string[];
}

/**
 * Writes a note in the transaction of another change: what somebody said while they added a lead. Check first
 * that the writer sees the record and that whoever is named in it does.
 */
export async function writeNote(
  tx: CompanyTx,
  actor: EventActor,
  { subject, text, mentions = [], ...of }: NewNote,
  key: CreationKey | null = null,
): Promise<Keyed<NoteRow>> {
  const keyed = await addNote(
    tx,
    {
      tenantId: actor.companyId,
      subjectKind: subject.kind,
      subjectId: subject.id,
      ...of,
      text,
      mentions: [...mentions],
      writtenBy: actor.memberId,
      ...firstVersion(actor),
    },
    key,
  );
  if (keyed.outcome === 'created') await tellOf(tx, actor, keyed.row, 'note.added', subject.label);
  return keyed;
}

/** The words themselves are not in the log: a note can be taken back, a line of the log never. */
export async function tellOf(
  tx: CompanyTx,
  actor: EventActor,
  { id, customerId, leadId, projectId, mentions }: NoteRow,
  type: 'note.added' | 'note.changed' | 'note.removed',
  label: string | null = null,
  told: readonly string[] = [],
): Promise<void> {
  await recordEvent(tx, actor, {
    type,
    subject: { id, label },
    customerId,
    leadId,
    projectId,
    facts:
      type === 'note.removed' ? {} : { mentions: mentions.filter((one) => !told.includes(one)) },
  });
}
