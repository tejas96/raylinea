import { describe, expect, it } from 'vitest';
import { checksumSha256Of } from '../../src/files/checksum';

/**
 * The checksum a device declares a file with: the store holds the upload to it, so
 * a device that computed another value could never store a file.
 */
const bytesOf = (text: string) => Uint8Array.from([...text].map((letter) => letter.charCodeAt(0)));

describe('checksumSha256Of — the SHA-256 of the bytes, in the base64 the api takes', () => {
  it.each([
    ['abc', 'ungWv48Bz+pBQUDeXa4iI7ADYaOWF3qctBD/YfIAFa0='],
    ['', '47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='],
  ])('the bytes of "%s"', (text, checksum) => {
    expect(checksumSha256Of(bytesOf(text))).toBe(checksum);
  });
});
