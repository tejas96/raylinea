/** What a file is for and may be, and the object store's own facts. */
export {
  FILE_KINDS,
  FILE_NAME_MAX,
  FILE_SIGNATURE_BYTES,
  type FileKind,
  type FileRefusal,
  type FileType,
  fileKindLineOf,
  fileRefusal,
  holdsType,
  isFileKind,
  READ_LINK_SECONDS,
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
