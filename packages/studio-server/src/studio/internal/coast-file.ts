import { Readable } from 'node:stream';
import { createInflateRaw } from 'node:zlib';
import type { Coordinate } from '@raylinea/domain';
import { askOf } from './weather-source';

/*
 * OpenStreetMap's coast file read straight off its server: the zip's own directory by
 * a ranged ask of its tail, then the shapefile's bytes alone, inflated as they arrive. Nothing is
 * written to disk, and only the one entry is fetched.
 */

/** OpenStreetMap's coastline as lines, in degrees (ODbL 1.0): 930 MB, rebuilt daily. */
const COAST_FILE = 'https://osmdata.openstreetmap.de/download/coastlines-split-4326.zip';
/** An hour for the shapefile to arrive whole on a slow line. */
const FILE_TIMEOUT_MS = 3_600_000;

/** Where the fields of a zip's records lie, in bytes (PKWARE's APPNOTE). */
const END = { signature: 0x06054b50, directoryLength: 12, directoryAt: 16, tail: 65_557 };
const LOCATOR = { size: 20, end64At: 8 };
const END64 = { size: 56, directoryLength: 40, directoryAt: 48 };
const ENTRY = {
  signature: 0x02014b50,
  size: 46,
  method: 10,
  compressed: 20,
  uncompressed: 24,
  nameLength: 28,
  extraLength: 30,
  commentLength: 32,
  localAt: 42,
};
const LOCAL = { size: 30, nameLength: 26, extraLength: 28 };
const ZIP64_EXTRA = { id: 1, sizeAt: 2, head: 4, field: 8 };
const SIGNATURE_BYTES = 4;
const TOO_BIG = 0xffffffff;
const DEFLATE = 8;

/** Bytes of the coast file, by a ranged ask. */
async function bytesOf(range: string, timeoutMs?: number): Promise<Response> {
  return askOf(COAST_FILE, timeoutMs, { Range: `bytes=${range}` });
}

const bufferOf = async (range: string) => Buffer.from(await (await bytesOf(range)).arrayBuffer());

/** The sizes a zip64 entry moved to its extra block, put back in place. */
function zip64Sizes(extra: Buffer, sizes: number[]): number[] {
  const found = [...sizes];
  for (
    let at = 0;
    at < extra.length;
    at += ZIP64_EXTRA.head + extra.readUInt16LE(at + ZIP64_EXTRA.sizeAt)
  ) {
    if (extra.readUInt16LE(at) !== ZIP64_EXTRA.id) continue;
    let field = at + ZIP64_EXTRA.head;
    found.forEach((value, index) => {
      if (value !== TOO_BIG) return;
      found[index] = Number(extra.readBigUInt64LE(field));
      field += ZIP64_EXTRA.field;
    });
  }
  return found;
}

/** The zip's directory, from its end record (and its zip64 one where the file is that large). */
async function directoryOf(): Promise<Buffer> {
  const tail = await bufferOf(`-${END.tail}`);
  const signature = Buffer.alloc(SIGNATURE_BYTES);
  signature.writeUInt32LE(END.signature);
  const end = tail.lastIndexOf(signature);
  if (end < 0) throw new Error('the coast file is not a zip');
  let at = tail.readUInt32LE(end + END.directoryAt);
  let length = tail.readUInt32LE(end + END.directoryLength);
  if (at === TOO_BIG) {
    const end64At = Number(tail.readBigUInt64LE(end - LOCATOR.size + LOCATOR.end64At));
    const end64 = await bufferOf(`${end64At}-${end64At + END64.size - 1}`);
    length = Number(end64.readBigUInt64LE(END64.directoryLength));
    at = Number(end64.readBigUInt64LE(END64.directoryAt));
  }
  return bufferOf(`${at}-${at + length - 1}`);
}

/** Where the one entry whose name ends so lies in the zip, and whether it is deflated. */
async function entryOf(suffix: string) {
  const directory = await directoryOf();
  for (let at = 0; directory.readUInt32LE(at) === ENTRY.signature; ) {
    const nameLength = directory.readUInt16LE(at + ENTRY.nameLength);
    const extraLength = directory.readUInt16LE(at + ENTRY.extraLength);
    const name = directory.toString('utf8', at + ENTRY.size, at + ENTRY.size + nameLength);
    if (name.endsWith(suffix)) {
      const extraAt = at + ENTRY.size + nameLength;
      const [, compressed = 0, localAt = 0] = zip64Sizes(
        directory.subarray(extraAt, extraAt + extraLength),
        [ENTRY.uncompressed, ENTRY.compressed, ENTRY.localAt].map((f) =>
          directory.readUInt32LE(at + f),
        ),
      );
      const local = await bufferOf(`${localAt}-${localAt + LOCAL.size - 1}`);
      const start =
        localAt +
        LOCAL.size +
        local.readUInt16LE(LOCAL.nameLength) +
        local.readUInt16LE(LOCAL.extraLength);
      return { start, compressed, deflated: directory.readUInt16LE(at + ENTRY.method) === DEFLATE };
    }
    at += ENTRY.size + nameLength + extraLength + directory.readUInt16LE(at + ENTRY.commentLength);
    if (at >= directory.length) break;
  }
  throw new Error(`the coast file holds no ${suffix}`);
}

/** Where the fields of a shapefile lie, in bytes (ESRI's 1998 white paper). */
const SHP = {
  header: 100,
  recordHead: 8,
  lengthAt: 4,
  wordBytes: 2,
  polyline: 3,
  partsAt: 36,
  pointsAt: 40,
  firstPartAt: 44,
  partBytes: 4,
  pointBytes: 16,
  latitudeAt: 8,
};

/** The lines of one PolyLine record, its parts each a line. */
function* recordLines(held: Buffer, content: number): Generator<Coordinate[]> {
  const parts = held.readInt32LE(content + SHP.partsAt);
  const points = held.readInt32LE(content + SHP.pointsAt);
  const partAt = (part: number) =>
    held.readInt32LE(content + SHP.firstPartAt + SHP.partBytes * part);
  const first = content + SHP.firstPartAt + SHP.partBytes * parts;
  for (let part = 0; part < parts; part += 1) {
    const to = part + 1 < parts ? partAt(part + 1) : points;
    const line: Coordinate[] = [];
    for (let point = partAt(part); point < to; point += 1) {
      const at = first + SHP.pointBytes * point;
      line.push({
        longitude: held.readDoubleLE(at),
        latitude: held.readDoubleLE(at + SHP.latitudeAt),
      });
    }
    yield line;
  }
}

/** Where the record that starts at `at` ends, or `-1` while it has not arrived whole. */
function recordEnd(held: Buffer, at: number): number {
  if (held.length - at < SHP.recordHead) return -1;
  const end = at + SHP.recordHead + held.readInt32BE(at + SHP.lengthAt) * SHP.wordBytes;
  return end <= held.length ? end : -1;
}

/** The lines of a shapefile's PolyLine records, read as its bytes arrive; its header is skipped. */
async function* shapeLines(bytes: AsyncIterable<Buffer>): AsyncGenerator<Coordinate[]> {
  let held = Buffer.alloc(0);
  let skip = SHP.header;
  for await (const chunk of bytes) {
    held = Buffer.concat([held, chunk]);
    const skipped = Math.min(skip, held.length);
    skip -= skipped;
    let at = skipped;
    for (let end = recordEnd(held, at); skip === 0 && end >= 0; end = recordEnd(held, at)) {
      const content = at + SHP.recordHead;
      if (held.readInt32LE(content) === SHP.polyline) yield* recordLines(held, content);
      at = end;
    }
    held = held.subarray(at);
  }
}

/** Every line of OpenStreetMap's coast, in the order the file holds them. */
export async function* coastLines(): AsyncGenerator<Coordinate[]> {
  const entry = await entryOf('.shp');
  const range = `${entry.start}-${entry.start + entry.compressed - 1}`;
  const answer = await bytesOf(range, FILE_TIMEOUT_MS);
  if (answer.body === null) throw new Error('the coast file came with no body');
  const raw = Readable.fromWeb(answer.body);
  yield* shapeLines(entry.deflated ? raw.pipe(createInflateRaw()) : raw);
}
