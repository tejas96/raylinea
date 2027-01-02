import { Inject, Injectable } from '@nestjs/common';
import { type FactBook, type FactValue, factsFor } from '@raylinea/domain';
import type { Actor } from '../auth/actor';
import type { CompanyTx } from '../db/company-db';
import { Registry } from '../registry';
import { type Subject, type SubjectRef, Subjects } from '../subjects/subjects';

/** The record whose facts are asked for, and what it belongs to. */
export type FactSubject = Subject & Pick<SubjectRef, 'kind'>;

export interface FactSource {
  /** The part of its facts' names before the point: `task`. */
  readonly name: string;
  /**
   * Its facts of this subject: of the record itself, or of the one that it belongs to. Nothing when there
   * is none, or none that the actor may see. A fact that is known and empty is `null` in it.
   */
  read(tx: CompanyTx, actor: Actor, subject: FactSubject): Promise<FactBook>;
}

/** The facts of one record, each with the field it stands in and the day of the last change. */
export function factsFrom(
  record: { readonly kind: string; readonly id: string; readonly at: Date },
  values: Readonly<Record<string, readonly [field: string, value: FactValue | Date]>>,
): FactBook {
  const { kind, id, at } = record;
  return Object.fromEntries(
    Object.entries(values).map(([name, [field, value]]) => [
      name,
      {
        value: value instanceof Date ? value.toISOString() : value,
        source: { kind, id, field },
        at: at.toISOString(),
      },
    ]),
  );
}

/** How a rule, a price or a template reads any record without knowing its module. A module adds its source. */
@Injectable()
export class FactSources extends Registry<FactSource> {
  // Explicit token: tsx (esbuild) emits no decorator metadata (apps/api/CLAUDE.md, Traps).
  constructor(@Inject(Subjects) private readonly subjects: Subjects) {
    super();
  }

  /**
   * All that is known of a record, as far as the actor may know it, or `null` when the record is gone or
   * not for their eyes.
   */
  async of(tx: CompanyTx, actor: Actor, ref: SubjectRef): Promise<FactBook | null> {
    const subject = await this.subjects.one(tx, actor, ref);
    if (subject === null) return null;
    const books: FactBook[] = [];
    for (const source of this.all()) {
      books.push(await source.read(tx, actor, { ...subject, kind: ref.kind }));
    }
    return factsFor(Object.assign({}, ...books), actor.rights);
  }
}
