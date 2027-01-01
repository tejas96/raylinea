/**
 * What a record points AT — the kind half of the product's ONE polymorphic pointer.
 * Every table naming a subject reads this union and declares no second one: the audit
 * entry that records the subject as it WAS, and the notification that deep-links to it.
 *
 * A readonly tuple, so contracts derives its `z.enum` and the migration mirrors the pgEnum from
 * this one list. The union GROWS with the slice that lands the row it names (Law 9) — a kind no
 * table holds yet is a pointer nothing can write.
 */
export const SUBJECT_KINDS = ['user_account', 'tenant_membership', 'invitation'] as const;
export type SubjectKind = (typeof SUBJECT_KINDS)[number];
