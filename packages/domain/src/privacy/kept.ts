/** What is kept of one person, in the order in which people ask for it. Its word is `keptData.<name>`. */
export const KEPT_KINDS = [
  'leads',
  'sites',
  'talks',
  'notes',
  'papers',
  'files',
  'tasks',
  'consents',
] as const;
export type KeptKind = (typeof KEPT_KINDS)[number];
