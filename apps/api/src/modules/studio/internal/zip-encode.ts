import { promisify } from 'node:util';
import { crc32, deflateRaw } from 'node:zlib';

/** Off the event loop: a large site's files take a while to squeeze. */
const squeeze = promisify<Uint8Array, Buffer>(deflateRaw);

/** Files in one ZIP, written with Node's own zlib: each squeezed, its name in UTF-8, none over four gigabytes. */
export interface ZipEntry {
  readonly name: string;
  readonly bytes: Uint8Array;
}

const TWO = 2;
const FOUR = 4;
type Field = readonly [size: typeof TWO | typeof FOUR, value: number];

/** Each part starts with its own mark, as the format has it. */
const FILE_MARK = 0x04034b50;
const LISTED_MARK = 0x02014b50;
const END_MARK = 0x06054b50;
/** What a reader must know to open it: version 2.0, for squeezed files. */
const VERSION = 20;
const NAMES_IN_UTF8 = 0x0800;
const DEFLATED = 8;

const SECONDS = 2;
const MINUTES = 32;
const HOURS = 2048;
const MONTHS = 32;
const YEARS = 512;
const FIRST_YEAR = 1980;

/** Numbers one after the other, the smallest byte first. */
function fields(all: readonly Field[]): Buffer {
  const out = Buffer.alloc(all.reduce((sum, [size]) => sum + size, 0));
  let at = 0;
  for (const [size, value] of all) at = out.writeUIntLE(value, at, size);
  return out;
}

/** A moment as the format keeps it: to two seconds, by the clock of UTC. */
const momentOf = (at: Date): readonly Field[] => [
  [
    TWO,
    at.getUTCHours() * HOURS +
      at.getUTCMinutes() * MINUTES +
      Math.floor(at.getUTCSeconds() / SECONDS),
  ],
  [
    TWO,
    (at.getUTCFullYear() - FIRST_YEAR) * YEARS + (at.getUTCMonth() + 1) * MONTHS + at.getUTCDate(),
  ],
];

export async function zipOf(entries: readonly ZipEntry[], madeAt: Date): Promise<Buffer> {
  const files: Buffer[] = [];
  const list: Buffer[] = [];
  let start = 0;
  for (const { name, bytes } of entries) {
    const named = Buffer.from(name, 'utf8');
    const squeezed = await squeeze(bytes);
    const told: readonly Field[] = [
      ...([
        [TWO, VERSION],
        [TWO, NAMES_IN_UTF8],
        [TWO, DEFLATED],
      ] as const),
      ...momentOf(madeAt),
      ...([
        [FOUR, crc32(bytes)],
        [FOUR, squeezed.length],
        [FOUR, bytes.length],
        [TWO, named.length],
        // It says nothing more of a file.
        [TWO, 0],
      ] as const),
    ];
    const file = Buffer.concat([fields([[FOUR, FILE_MARK], ...told]), named, squeezed]);
    files.push(file);
    // No remark, on the first disk, with no marks of its own.
    const listed: readonly Field[] = [
      ...([
        [TWO, 0],
        [TWO, 0],
        [TWO, 0],
        [FOUR, 0],
      ] as const),
      [FOUR, start],
    ];
    list.push(fields([[FOUR, LISTED_MARK], [TWO, VERSION], ...told, ...listed]), named);
    start += file.length;
  }
  const listed = Buffer.concat(list);
  const end = fields([
    [FOUR, END_MARK],
    [TWO, 0],
    [TWO, 0],
    [TWO, entries.length],
    [TWO, entries.length],
    [FOUR, listed.length],
    [FOUR, start],
    [TWO, 0],
  ]);
  return Buffer.concat([...files, listed, end]);
}
