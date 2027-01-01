import type { FileContentType } from '@raylinea/domain';

/** What a saved file is called on the device of the person who saves it. */

/** The ending of each type, so a device opens it with the right app. */
const ENDING: Readonly<Record<FileContentType, string>> = {
  'image/png': 'png',
  'image/jpeg': 'jpg',
  'image/webp': 'webp',
  'text/csv': 'csv',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'xlsx',
  'application/pdf': 'pdf',
  'application/json': 'json',
  'image/vnd.dwg': 'dwg',
  'image/vnd.dxf': 'dxf',
  'application/gzip': 'gz',
  'application/zip': 'zip',
  'model/gltf-binary': 'glb',
  'model/vnd.collada+xml': 'dae',
  'application/x-staad': 'std',
};
/** A name that a person typed, or took from their own file, may end in one already. */
const TYPED_ENDING = new RegExp(`\\.(${[...Object.values(ENDING), 'jpeg'].join('|')})$`, 'i');

/** A letter takes three bytes in Devanagari, and a file system stops at 255. */
const LETTERS_MAX = 80;

/** For a name with no letter that a file may have. */
const NAMELESS = 'file';
const HEX = 16;

const SLASHES = /[\\/|:]/g;
/** No file system takes these; and control signs, with those that turn the text after them around. */
const REFUSED = /[<>"*?\p{Cc}\u202a-\u202e\u2066-\u2069]/gu;

/** "BOM - Design 1 - Kulkarni.pdf": safe on every device, whatever the words in it are. */
export function fileNameOf(name: string, contentType: FileContentType): string {
  const plain = name
    .replace(TYPED_ENDING, '')
    .replace(SLASHES, '-')
    .replace(REFUSED, '')
    .replace(/\s+/g, ' ')
    .trim()
    // A name that starts with a dot is a hidden file.
    .replace(/^\.+/, '');
  const said = [...plain].slice(0, LETTERS_MAX).join('').trim();
  return `${said || NAMELESS}.${ENDING[contentType]}`;
}

/**
 * The header that saves a file under its name (RFC 6266): the exact one in `filename*`, and in
 * `filename` its plain letters for a reader that knows no other.
 */
export function asAttachment(fileName: string): string {
  const plain = fileName
    .normalize('NFKD')
    .replace(/[^\x20-\x7e]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  const exact = encodeURIComponent(fileName).replace(
    /['()*]/g,
    (sign) => `%${sign.charCodeAt(0).toString(HEX).toUpperCase()}`,
  );
  return `attachment; filename="${plain.startsWith('.') ? `${NAMELESS}${plain}` : plain}"; filename*=UTF-8''${exact}`;
}
