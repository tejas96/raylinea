import { crc32, deflateRawSync } from 'node:zlib';

/** The marks and sizes of the ZIP format (PKWARE APPNOTE 4.3). */
const LOCAL = { mark: 0x04034b50, size: 30 } as const;
const CENTRAL = { mark: 0x02014b50, size: 46 } as const;
const END = { mark: 0x06054b50, size: 22 } as const;
const VERSION = 20;
/** Names are UTF-8. */
const FLAGS = 0x0800;
const DEFLATED = 8;
/** 1 January 1980, the first day the format knows: the files carry no time of their own. */
const FIRST_DAY = 0x0021;

interface ZipEntry {
  readonly name: string;
  readonly bytes: Uint8Array;
}

/** One number of a header, in two bytes or in four. */
type Field = (buffer: Buffer, at: number) => number;
const short =
  (value: number): Field =>
  (buffer, at) =>
    buffer.writeUInt16LE(value, at);
const long =
  (value: number): Field =>
  (buffer, at) =>
    buffer.writeUInt32LE(value, at);

function header(size: number, mark: number, fields: readonly Field[]): Buffer {
  const buffer = Buffer.alloc(size);
  let at = long(mark)(buffer, 0);
  for (const write of fields) at = write(buffer, at);
  return buffer;
}

/** One ZIP file of the entries, in their order. */
export function zipOf(entries: readonly ZipEntry[]): Buffer {
  const files: Buffer[] = [];
  const directory: Buffer[] = [];
  let offset = 0;
  for (const entry of entries) {
    const name = Buffer.from(entry.name, 'utf8');
    const packed = deflateRawSync(entry.bytes);
    const shared = [
      short(VERSION),
      short(FLAGS),
      short(DEFLATED),
      short(0),
      short(FIRST_DAY),
      long(crc32(entry.bytes)),
      long(packed.length),
      long(entry.bytes.length),
      short(name.length),
      short(0),
    ];
    files.push(header(LOCAL.size, LOCAL.mark, shared), name, packed);
    directory.push(
      header(CENTRAL.size, CENTRAL.mark, [
        short(VERSION),
        ...shared,
        short(0),
        short(0),
        short(0),
        long(0),
        long(offset),
      ]),
      name,
    );
    offset += LOCAL.size + name.length + packed.length;
  }
  const listed = Buffer.concat(directory);
  const end = header(END.size, END.mark, [
    short(0),
    short(0),
    short(entries.length),
    short(entries.length),
    long(listed.length),
    long(offset),
    short(0),
  ]);
  return Buffer.concat([...files, listed, end]);
}
