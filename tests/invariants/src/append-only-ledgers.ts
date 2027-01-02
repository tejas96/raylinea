/**
 * The append-only ledgers that EXIST, each named with its law. `tenancy-rls` asserts from the
 * catalog that no RLS-subject role holds UPDATE on any column, DELETE or TRUNCATE on them — a
 * privilege question that cannot be fooled by an unrelated error, where the older form ran an
 * `update` and accepted any exception. A table nobody built matches no catalog row and passes
 * silently, so a ledger joins this list in the change that lands it, and the list is
 * asserted non-empty.
 */
export const APPEND_ONLY_LEDGERS: Record<string, string> = {
  orchestration_outbox:
    'a handoff to Temporal, written in its change’s transaction; only the dispatcher marks it, on ' +
    'the admin path',
  event:
    'what happened, to what, by whom; only the nightly job of the log removes an old entry, on the ' +
    'admin path',
  consent:
    'each yes and each stop of a person, which is the proof: a later word is a new row, and it stays ' +
    'when the data of the person goes',
};
