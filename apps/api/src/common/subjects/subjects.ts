import { Injectable } from '@nestjs/common';
import type { SubjectKind } from '@raylinea/domain';
import type { Actor } from '../auth/actor';
import type { CompanyTx } from '../db/company-db';
import { Registry } from '../registry';

/** A record by its kind and id: what a to-do, a file or an event is about. */
export interface SubjectRef {
  readonly kind: string;
  readonly id: string;
}

/** What another module may know of a record: its name now, and what it belongs to. */
export interface Subject {
  readonly id: string;
  readonly label: string;
  readonly customerId?: string | null;
  readonly leadId?: string | null;
  readonly projectId?: string | null;
  /** The member it is about, or is given to. */
  readonly memberId?: string | null;
}

export interface SubjectReader {
  readonly name: SubjectKind;
  /** Those of the ids that exist and that the actor may see. */
  read(tx: CompanyTx, actor: Actor, ids: readonly string[]): Promise<readonly Subject[]>;
  /**
   * The members who see it, for a kind that takes notes: only they can be named in one. People from
   * outside are among them only where they are asked for, as they read no note.
   */
  seenBy?(
    tx: CompanyTx,
    companyId: string,
    id: string,
    more?: { readonly withOutside: boolean },
  ): Promise<readonly string[]>;
}

const keyOf = (ref: SubjectRef) => `${ref.kind}:${ref.id}`;

/** How a module reads another module's record without knowing it. A module registers its kind. */
@Injectable()
export class Subjects extends Registry<SubjectReader> {
  /** The record, or `null` when it is gone, of an unknown kind or not for the actor's eyes. */
  async one(tx: CompanyTx, actor: Actor, ref: SubjectRef): Promise<Subject | null> {
    const [found] = (await this.named(ref.kind)?.read(tx, actor, [ref.id])) ?? [];
    return found ?? null;
  }

  /** The names of many at once, for a list; one the actor may not see is `null`. */
  async labels(
    tx: CompanyTx,
    actor: Actor,
    refs: readonly SubjectRef[],
  ): Promise<(ref: SubjectRef) => string | null> {
    const found = new Map<string, string>();
    for (const reader of this.all()) {
      const ids = refs.filter((ref) => ref.kind === reader.name).map((ref) => ref.id);
      if (ids.length === 0) continue;
      for (const { id, label } of await reader.read(tx, actor, [...new Set(ids)])) {
        found.set(keyOf({ kind: reader.name, id }), label);
      }
    }
    return (ref) => found.get(keyOf(ref)) ?? null;
  }
}
