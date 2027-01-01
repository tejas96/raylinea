/**
 * Where a file's bytes sit in the store: the company, then the file, both ids the server minted.
 * Nothing a client sent — a name, a path — ever reaches a key, so no upload can land outside its
 * own company's prefix.
 */
export function objectKeyOf(tenantId: string, fileId: string): string {
  return `${tenantId}/${fileId}`;
}

/**
 * Where a document the platform made sits: the company, then the record it belongs to, then its copy
 * where the record's copies differ. One key for each, so a step that runs again stores over its own
 * bytes and never leaves a second object.
 */
export function documentKeyOf(
  tenantId: string,
  subjectKind: string,
  subjectRef: string,
  copy: string | null,
): string {
  const record = `${tenantId}/${subjectKind}/${subjectRef}`;
  return copy === null ? record : `${record}/${copy}`;
}
