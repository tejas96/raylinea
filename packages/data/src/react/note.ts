'use client';
import type { MemberFace } from '@raylinea/contracts';
import type { Read, SubjectKind } from '@raylinea/domain';
import { companyReads } from '../cache/keys';
import { useCompanyRead } from './company-read';
import { useRepositories } from './context';
import { useSettled } from './settled';
import { useWrite } from './write';

/** Who may see a record, by some letters of the name; `null` asks for nobody. */
export function useNotePeople(
  subject: { readonly kind: SubjectKind; readonly id: string },
  typed: string | null,
): Read<readonly MemberFace[]> {
  const { note } = useRepositories();
  const search = useSettled(typed ?? '');
  return useCompanyRead(
    companyReads.notePeople(subject.kind, subject.id, search),
    (signal) => note.people(subject, search, signal),
    { enabled: typed !== null, isEmpty: (people) => people.length === 0 },
  );
}

export function useNoteActs() {
  const { note } = useRepositories();
  return {
    create: useWrite(note.create),
    change: useWrite(note.change, { key: ({ id }) => id }),
    remove: useWrite(note.remove, { key: (id) => id }),
  };
}
