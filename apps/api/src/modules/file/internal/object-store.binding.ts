import type { ObjectStore } from '@raylinea/contracts';
import {
  FILE_STORE_ATTEMPTS,
  FILE_STORE_CONNECT_MS,
  FILE_STORE_REQUEST_MS,
  STORAGE_PROVIDERS,
  type StorageProvider,
} from '@raylinea/domain';
import type { ApiEnv } from '../../../config/env';
import { AbsentObjectStore } from './object-store.absent';
import { S3ObjectStore } from './object-store.s3';

type StoreEnv = Pick<
  ApiEnv,
  | 'NODE_ENV'
  | 'OBJECT_STORE_PROVIDER'
  | 'OBJECT_STORE_ENDPOINT'
  | 'OBJECT_STORE_REGION'
  | 'OBJECT_STORE_BUCKET'
  | 'OBJECT_STORE_ACCESS_KEY_ID'
  | 'OBJECT_STORE_SECRET_ACCESS_KEY'
  | 'OBJECT_STORE_FORCE_PATH_STYLE'
>;

/**
 * The store a boot binds, decided from its settings alone. In development with no store configured
 * it is the absent one, said in the log, so the api still boots on a machine without one. In
 * production a missing store and the development `local` one stop the boot with the reason; an
 * unknown provider stops it everywhere.
 */
export function objectStoreFor(env: StoreEnv, warn: (message: string) => void): ObjectStore {
  const provider = env.OBJECT_STORE_PROVIDER;
  if (provider === undefined) {
    if (env.NODE_ENV === 'production') {
      throw new Error('No object store configured. Set every OBJECT_STORE_ variable.');
    }
    warn('No object store configured: nothing is stored and no client can upload a file.');
    return new AbsentObjectStore();
  }
  if (!isStorageProvider(provider)) {
    throw new Error(
      `OBJECT_STORE_PROVIDER "${provider}" is not one of: ${STORAGE_PROVIDERS.join(', ')}.`,
    );
  }
  if (provider === 'local' && env.NODE_ENV === 'production') {
    throw new Error(
      'The local object store is a development container and never runs in production.',
    );
  }
  return new S3ObjectStore({
    provider,
    endpoint: required(env.OBJECT_STORE_ENDPOINT),
    region: required(env.OBJECT_STORE_REGION),
    bucket: required(env.OBJECT_STORE_BUCKET),
    accessKeyId: required(env.OBJECT_STORE_ACCESS_KEY_ID),
    secretAccessKey: required(env.OBJECT_STORE_SECRET_ACCESS_KEY),
    forcePathStyle: env.OBJECT_STORE_FORCE_PATH_STYLE,
    timeouts: { connectMs: FILE_STORE_CONNECT_MS, requestMs: FILE_STORE_REQUEST_MS },
    maxAttempts: FILE_STORE_ATTEMPTS,
  });
}

function isStorageProvider(value: string): value is StorageProvider {
  return (STORAGE_PROVIDERS as readonly string[]).includes(value);
}

/** The env schema already refuses a partial set; this only narrows what it proved. */
function required(value: string | undefined): string {
  if (value === undefined) throw new Error('an OBJECT_STORE_ variable is missing');
  return value;
}
