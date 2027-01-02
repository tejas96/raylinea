import { Inject, Injectable, type OnModuleInit } from '@nestjs/common';
import { NoticeRules } from '../../common/notices/notice-rules';
import { PersonalData } from '../../common/personal-data/personal-data';
import { countNotesOf, dropNotesOf, notesOf } from './note.repository';

/** Whoever is named in a note is told, once for each note, and a note goes with the person it is about. */
@Injectable()
export class NoteLinks implements OnModuleInit {
  // Explicit tokens: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(
    @Inject(NoticeRules) private readonly notices: NoticeRules,
    @Inject(PersonalData) private readonly data: PersonalData,
  ) {}

  onModuleInit(): void {
    this.notices.register({
      name: 'note.mentioned',
      kind: 'note.mentioned',
      types: ['note.added', 'note.changed'],
      to: async ({ facts: { mentions } }) =>
        Array.isArray(mentions) ? mentions.filter((id) => typeof id === 'string') : [],
    });
    this.data.register({
      name: 'note',
      kept: async (tx, companyId, customerId) => [
        { what: 'notes', count: await countNotesOf(tx, companyId, customerId), stays: false },
      ],
      take: async (tx, companyId, customerId) => ({
        notes: await notesOf(tx, companyId, customerId),
      }),
      clear: async (tx, companyId, customerId) => {
        await dropNotesOf(tx, companyId, customerId);
        return [];
      },
    });
  }
}
