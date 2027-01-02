import type { Right } from '../rights';

const MEGABYTE = 1_048_576;
const DAY_MS = 24 * 60 * 60 * 1_000;

/** The types a file can be stored as, with what the first bytes of each always hold. */
const FILE_TYPES = {
  'image/png': { ending: 'png', holds: [{ at: 0, bytes: [0x89, 0x50, 0x4e, 0x47] }] },
  'image/jpeg': { ending: 'jpg', holds: [{ at: 0, bytes: [0xff, 0xd8, 0xff] }] },
  'image/webp': {
    ending: 'webp',
    holds: [
      { at: 0, bytes: [0x52, 0x49, 0x46, 0x46] },
      { at: 8, bytes: [0x57, 0x45, 0x42, 0x50] },
    ],
  },
  'application/pdf': { ending: 'pdf', holds: [{ at: 0, bytes: [0x25, 0x50, 0x44, 0x46] }] },
  'application/zip': { ending: 'zip', holds: [{ at: 0, bytes: [0x50, 0x4b] }] },
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
    ending: 'xlsx',
    holds: [{ at: 0, bytes: [0x50, 0x4b] }],
  },
  // Plain text begins with nothing of its own. Whoever reads the file says what is wrong with it.
  'text/csv': { ending: 'csv', holds: [] },
} as const;
export type FileType = keyof typeof FILE_TYPES;

/** Enough first bytes to tell each type above from the others. */
export const FILE_SIGNATURE_BYTES = 16;

const IMAGES = ['image/png', 'image/jpeg', 'image/webp'] as const;

interface FileKindLine {
  readonly types: readonly FileType[];
  readonly maxBytes: number;
  /** `server`: only a job of ours makes one, and nobody uploads it. */
  readonly from: 'person' | 'server';
  /** Who may open it, besides being able to see the record it hangs on. */
  readonly right?: Right | 'owner';
  /** It is taken away by itself so long after it was made. */
  readonly lifeMs?: number;
}

/** What a file is for, by permanent name. A module adds its line. */
export const FILE_KINDS = {
  photo: { types: IMAGES, maxBytes: 3 * MEGABYTE, from: 'person' },
  logo: { types: IMAGES, maxBytes: 3 * MEGABYTE, from: 'person' },
  /** A photo from a site, a paper of an office: on a to-do, and later on a lead or a project. */
  attachment: {
    types: [...IMAGES, 'application/pdf'],
    maxBytes: 15 * MEGABYTE,
    from: 'person',
  },
  /** A list of old customers. It is read once, and the list is not kept lying about. */
  leadList: {
    types: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', 'text/csv'],
    maxBytes: 10 * MEGABYTE,
    from: 'person',
    right: 'lead.import',
    lifeMs: DAY_MS,
  },
  companyDownload: {
    types: ['application/zip'],
    maxBytes: 1_024 * MEGABYTE,
    from: 'server',
    right: 'owner',
    // All data of a company in one file is no file to leave lying about.
    lifeMs: DAY_MS,
  },
} as const satisfies Readonly<Record<string, FileKindLine>>;
export type FileKind = keyof typeof FILE_KINDS;

const LINES: Readonly<Record<FileKind, FileKindLine>> = FILE_KINDS;

/** The kinds a person uploads, for the request that asks for a link. */
export const UPLOAD_KINDS = (Object.keys(FILE_KINDS) as readonly FileKind[]).filter(
  (kind) => LINES[kind].from === 'person',
);

export function isFileKind(name: string): name is FileKind {
  return Object.hasOwn(FILE_KINDS, name);
}

export function fileKindLineOf(kind: FileKind): FileKindLine {
  return LINES[kind];
}

/** The kinds that are taken away by themselves. */
export const SHORT_LIVED_KINDS = (Object.keys(FILE_KINDS) as readonly FileKind[]).flatMap(
  (kind) => {
    const { lifeMs } = LINES[kind];
    return lifeMs === undefined ? [] : [{ kind, lifeMs }];
  },
);

export const FILE_NAME_MAX = 200;
/** How many a person sends at once. */
export const FILES_AT_ONCE_MAX = 10;
/** Of one paper, by the link of a customer, so that no address can fill the store: a bill has a few pages. */
export const PAPERS_BY_LINK_MAX = 10;

/** How long the link to send one file works, and the link to open one. */
export const UPLOAD_LINK_SECONDS = 900;
export const READ_LINK_SECONDS = 900;
/** A file that was declared and never came is forgotten after this long. */
export const UNFINISHED_FILE_LIFE_MS = DAY_MS;

export type FileRefusal = 'tooLarge' | 'wrongType';

/** Why a file cannot be one of its kind, or `null`. */
export function fileRefusal(
  kind: FileKind,
  file: { readonly type: string; readonly bytes: number },
): FileRefusal | null {
  const line = LINES[kind];
  if (!line.types.some((type) => type === file.type)) return 'wrongType';
  return file.bytes > line.maxBytes ? 'tooLarge' : null;
}

/** Whether the first bytes are those of the type: what a device says a file is proves nothing. */
export function holdsType(type: string, firstBytes: Uint8Array): boolean {
  if (!Object.hasOwn(FILE_TYPES, type)) return false;
  return FILE_TYPES[type as FileType].holds.every(({ at, bytes }) =>
    bytes.every((byte, index) => firstBytes[at + index] === byte),
  );
}
