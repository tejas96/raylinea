/**
 * Where a stored file's bytes live, so moving vendor is copying objects and never guessing. A vendor
 * is a new value here and a new set of store settings — never adapter code, because every store the
 * suite uses speaks the S3 API. `local` is the development container and never runs in production.
 */
export const STORAGE_PROVIDERS = ['local'] as const;
export type StorageProvider = (typeof STORAGE_PROVIDERS)[number];

/**
 * How long the api waits on the store before it answers "unavailable, try again": a HEAD and a
 * few-byte read, so seconds, not the minute an S3 client would otherwise wait. One retry covers a
 * dropped connection without doubling a real outage's wait.
 */
export const FILE_STORE_CONNECT_MS = 2_000;
export const FILE_STORE_REQUEST_MS = 5_000;
export const FILE_STORE_ATTEMPTS = 2;
