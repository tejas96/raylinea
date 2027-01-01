import { randomBytes, type ScryptOptions, scrypt, timingSafeEqual } from 'node:crypto';

/** What one guess costs: about 64 MB and a tenth of a second. The numbers stand in each stored hash. */
const COST = { N: 65_536, r: 8, p: 1 } as const;
const SALT_BYTES = 16;
const KEY_BYTES = 32;
/** Node refuses more memory than this; scrypt needs 128 × N × r. */
const MEMORY_FACTOR = 130;

function keyOf(
  password: string,
  salt: Buffer,
  cost: Required<Pick<ScryptOptions, 'N' | 'r' | 'p'>>,
) {
  const maxmem = MEMORY_FACTOR * cost.N * cost.r;
  return new Promise<Buffer>((resolve, reject) => {
    // One typed text gives one password, whichever way a keyboard writes an accent.
    scrypt(password.normalize('NFKC'), salt, KEY_BYTES, { ...cost, maxmem }, (error, key) => {
      if (error === null) resolve(key);
      else reject(error);
    });
  });
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const key = await keyOf(password, salt, COST);
  return ['scrypt', COST.N, COST.r, COST.p, salt.toString('base64'), key.toString('base64')].join(
    '$',
  );
}

/** A hash of nothing anybody knows: an unknown account is checked against it, and takes as long. */
const nobody = hashPassword(randomBytes(KEY_BYTES).toString('base64'));

/** Whether a password is the stored one. The same work is done when there is none. */
export async function isPassword(password: string, stored: string | null): Promise<boolean> {
  const [, n, r, p, salt = '', key = ''] = (stored ?? (await nobody)).split('$');
  const expected = Buffer.from(key, 'base64');
  const found = await keyOf(password, Buffer.from(salt, 'base64'), {
    N: Number(n),
    r: Number(r),
    p: Number(p),
  });
  return timingSafeEqual(found, expected) && stored !== null;
}
