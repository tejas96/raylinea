import type { FileContentType } from './vocabulary';

/**
 * What the first bytes of each type always hold. An upload link cannot bind the type — the S3
 * presigner leaves `Content-Type` unsigned — so a confirmed file is read back and held to these:
 * bytes that are not the declared type are never made readable.
 */
const SIGNATURES: Readonly<Record<FileContentType, readonly number[]>> = {
  'image/png': [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
  'image/jpeg': [0xff, 0xd8, 0xff],
};

/** How many leading bytes to read from the store. */
export const FILE_SIGNATURE_BYTES = 512;

export function matchesFileSignature(type: FileContentType, firstBytes: Uint8Array): boolean {
  return SIGNATURES[type].every((byte, index) => firstBytes[index] === byte);
}
