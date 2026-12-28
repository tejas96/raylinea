/** How wide and high a picture is, in its own dots. */
export interface PictureSize {
  readonly width: number;
  readonly height: number;
}

/** A PNG opens with its header block: the size stands after its signature, its length and its name. */
const PNG_WIDTH_AT = 16;
const PNG_HEIGHT_AT = 20;
const PNG_HEADER_END = 24;

/** Each block of a JPEG is `FF`, its kind, then its length; the frame's holds the size. */
const JPEG_MARK = 0xff;
const JPEG_FIRST_BLOCK = 2;
const JPEG_BASELINE = 0xc0;
const JPEG_EXTENDED = 0xc1;
const JPEG_PROGRESSIVE = 0xc2;
const JPEG_FRAMES: ReadonlySet<number> = new Set([JPEG_BASELINE, JPEG_EXTENDED, JPEG_PROGRESSIVE]);
const JPEG_HEIGHT_AT = 5;
const JPEG_WIDTH_AT = 7;
const JPEG_FRAME_HEAD = 9;

function jpegSize(view: DataView): PictureSize | null {
  let at = JPEG_FIRST_BLOCK;
  while (at + JPEG_FRAME_HEAD <= view.byteLength && view.getUint8(at) === JPEG_MARK) {
    if (JPEG_FRAMES.has(view.getUint8(at + 1))) {
      return {
        width: view.getUint16(at + JPEG_WIDTH_AT),
        height: view.getUint16(at + JPEG_HEIGHT_AT),
      };
    }
    at += 2 + view.getUint16(at + 2);
  }
  return null;
}

/** The size as the file itself says it; `null` where it does not. */
export function pictureSizeOf(
  bytes: Uint8Array,
  contentType: 'image/png' | 'image/jpeg',
): PictureSize | null {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (contentType === 'image/jpeg') return jpegSize(view);
  return view.byteLength < PNG_HEADER_END
    ? null
    : { width: view.getUint32(PNG_WIDTH_AT), height: view.getUint32(PNG_HEIGHT_AT) };
}
