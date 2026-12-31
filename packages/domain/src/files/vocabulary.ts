/**
 * Where a stored file's bytes live: the store a row
 * names, so moving vendor is copying objects and re-pointing rows, never guessing. A vendor is a
 * new value here and a new set of store settings — never adapter code, because every store the
 * suite uses speaks the S3 API. `local` is the development container and never runs in
 * production. The migration mirrors this tuple as a pgEnum (invariant `enum-parity`); it never
 * crosses the wire.
 */
export const STORAGE_PROVIDERS = ['local'] as const;
export type StorageProvider = (typeof STORAGE_PROVIDERS)[number];

/**
 * Every type a stored file may be. It GROWS with the slice that first stores a new type (Law 9),
 * and each kind in `rules.ts` takes a subset of it. Held in the database by the CHECK
 * `file_content_type_known` — the `.xlsx` type is longer than a pgEnum label may be — and read back
 * against the contract by invariant `enum-parity`.
 */
export const FILE_CONTENT_TYPES = [
  'image/png',
  'image/jpeg',
  /** A piece of a picture with see-through edges, a drone map's. */
  'image/webp',
  'text/csv',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  /** A document the platform renders — an invoice's PDF; no upload rule takes it. */
  'application/pdf',
  /** A plan's lines, read from a DWG, DXF or PDF: text the studio draws. */
  'application/json',
  /**
   * A CAD plan read on the server alone (`CAD_PLAN_CONTENT_TYPES`): a DWG, or a DXF saved in binary. A DXF that we
   * make ourselves, of a design's drawings, is text.
   */
  'image/vnd.dwg',
  'image/vnd.dxf',
  /** A house in 3D for its customer: a glTF model, zipped. */
  'application/gzip',
  /** A design for another program: its 3D as glTF and as COLLADA, its steel for STAAD.Pro, what PVsyst reads, and all of them in one. */
  'model/gltf-binary',
  'model/vnd.collada+xml',
  'application/x-staad',
  'application/zip',
] as const;
export type FileContentType = (typeof FILE_CONTENT_TYPES)[number];
