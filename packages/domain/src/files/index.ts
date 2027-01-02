/** What a file is for and may be, and the object store's own facts. */
export { csvOf } from './csv';
export {
  FILE_KINDS,
  FILE_NAME_MAX,
  FILE_SIGNATURE_BYTES,
  FILES_AT_ONCE_MAX,
  type FileKind,
  type FileRefusal,
  type FileType,
  fileKindLineOf,
  fileRefusal,
  holdsType,
  isFileKind,
  PAPERS_BY_LINK_MAX,
  READ_LINK_SECONDS,
  SHORT_LIVED_KINDS,
  UNFINISHED_FILE_LIFE_MS,
  UPLOAD_KINDS,
  UPLOAD_LINK_SECONDS,
} from './kinds';
export {
  FILE_STORE_ATTEMPTS,
  FILE_STORE_CONNECT_MS,
  FILE_STORE_REQUEST_MS,
  STORAGE_PROVIDERS,
  type StorageProvider,
} from './store';
