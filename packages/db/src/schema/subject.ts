import { SUBJECT_KINDS } from '@raylinea/domain';
import { pgEnum } from 'drizzle-orm/pg-core';

/**
 * What a record points AT — the kind half of the product's ONE polymorphic pointer.
 * It belongs to no single table: the audit entry and the notification both name their
 * subject with it, so it sits beside neither. pgEnum hand-mirrors domain's tuple (invariant
 * `enum-parity` proves the pair equal).
 */
export const subjectKind = pgEnum('subject_kind', SUBJECT_KINDS);
