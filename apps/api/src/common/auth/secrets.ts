import { createHash, randomBytes } from 'node:crypto';

const SECRET_BYTES = 32;

/** The secret of a session or a link: nobody guesses it, so its plain hash is enough to keep. */
export function randomSecret(): string {
  return randomBytes(SECRET_BYTES).toString('base64url');
}

export function hashSecret(secret: string): string {
  return createHash('sha256').update(secret).digest('hex');
}
