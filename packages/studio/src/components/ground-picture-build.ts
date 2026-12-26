'use client';
import type { SkyPicturePiece } from '@raylinea/contracts';
import type { GroundBox } from '@raylinea/domain';
import { CanvasTexture, Color, SRGBColorSpace } from 'three';
import { fadeShare } from './picture-ground-room';
import type { GroundPicture } from './StudioGroundLayer';

/**
 * A layer of the ground's picture built in the browser: its pieces decoded and drawn
 * onto one canvas, its edge faded into what lies under it, as one texture.
 */

/** The texture side the GPU takes on every device we serve. */
const TEXTURE_MAX_PX = 4_096;
/** A pixel's red, green, blue and alpha. */
const PIXEL_BYTES = 4;
/** The edge colour is the mean of the outer ring of the picture shrunk to this many pixels a side. */
const EDGE_SAMPLE_PX = 8;
const CHANNEL_MAX = 255;
/**
 * How far the ground beyond the picture leans from the picture's own ground colour to the page's:
 * a little, so it still reads as ground, never as an empty page round a card.
 */
const SURROUND_TO_PAGE = 0.12;
/** How sharp the picture stays when seen at a slant. */
const ANISOTROPY = 8;
/**
 * A piece decoded. Asked with CORS, as the chip's thumbnail is: Google's pictures and tiles let any
 * page read them, so the browser keeps one copy that the ground, the chip and the roof tops share.
 */
export async function imageOf(source: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.src = source;
  await image.decode();
  return image;
}

/**
 * The ground beyond the picture: the picture's own colour at its edge, leaning to the page's, so
 * the picture runs on into a calm ground that the haze takes into the page.
 */
function surroundOf(canvas: HTMLCanvasElement, page: string): Color | null {
  const small = document.createElement('canvas');
  small.width = EDGE_SAMPLE_PX;
  small.height = EDGE_SAMPLE_PX;
  const context = small.getContext('2d');
  if (context === null) return null;
  context.drawImage(canvas, 0, 0, EDGE_SAMPLE_PX, EDGE_SAMPLE_PX);
  const pixels = context.getImageData(0, 0, EDGE_SAMPLE_PX, EDGE_SAMPLE_PX).data;
  const last = EDGE_SAMPLE_PX - 1;
  const sum = [0, 0, 0];
  let count = 0;
  for (let y = 0; y <= last; y += 1) {
    for (let x = 0; x <= last; x += 1) {
      if (x !== 0 && x !== last && y !== 0 && y !== last) continue;
      const at = (y * EDGE_SAMPLE_PX + x) * PIXEL_BYTES;
      sum.forEach((total, channel) => {
        sum[channel] = total + (pixels[at + channel] ?? 0);
      });
      count += 1;
    }
  }
  const [red = 0, green = 0, blue = 0] = sum.map((total) => total / count / CHANNEL_MAX);
  return new Color()
    .setRGB(red, green, blue, SRGBColorSpace)
    .lerp(new Color(page), SURROUND_TO_PAGE);
}

/**
 * The picture's sides fade into what lies under them: into the ground's colour (`edge`), or, when
 * `seeThrough`, to see-through — so the sharp picture runs on into the softer one under it.
 */
function fadeEdges(
  context: CanvasRenderingContext2D,
  edge: string,
  width: number,
  height: number,
  seeThrough: boolean,
) {
  const across = Math.round(width * fadeShare());
  const along = Math.round(height * fadeShare());
  const clear = edge.replace('rgb(', 'rgba(').replace(')', ', 0)');
  // To see-through: each strip takes away what it covers, most at the outer edge.
  if (seeThrough) context.globalCompositeOperation = 'destination-out';
  const strips = [
    { from: [0, 0], to: [across, 0], box: [0, 0, across, height] },
    { from: [width, 0], to: [width - across, 0], box: [width - across, 0, across, height] },
    { from: [0, 0], to: [0, along], box: [0, 0, width, along] },
    { from: [0, height], to: [0, height - along], box: [0, height - along, width, along] },
  ] as const;
  for (const { from, to, box } of strips) {
    const fade = context.createLinearGradient(from[0], from[1], to[0], to[1]);
    fade.addColorStop(0, edge);
    fade.addColorStop(1, clear);
    context.fillStyle = fade;
    context.fillRect(box[0], box[1], box[2], box[3]);
  }
  context.globalCompositeOperation = 'source-over';
}

/** A box of the ground, in metres east and north of the pin. */
type Box = GroundBox;

/**
 * The part of a canvas laid over `box` that lies inside `square` (the square lies inside the
 * picture: `groundRoomOf`), cut at whole pixels, and the ground that part covers.
 */
function cutTo(canvas: HTMLCanvasElement, box: Box, square: Box) {
  const across = (east: number) =>
    Math.round(((east - box.west) / (box.east - box.west)) * canvas.width);
  const down = (north: number) =>
    Math.round(((box.north - north) / (box.north - box.south)) * canvas.height);
  const left = Math.max(0, across(square.west));
  const right = Math.min(canvas.width, across(square.east));
  const top = Math.max(0, down(square.north));
  const foot = Math.min(canvas.height, down(square.south));
  const cut = document.createElement('canvas');
  cut.width = Math.max(1, right - left);
  cut.height = Math.max(1, foot - top);
  cut
    .getContext('2d')
    ?.drawImage(canvas, left, top, cut.width, cut.height, 0, 0, cut.width, cut.height);
  const metresAcross = (box.east - box.west) / canvas.width;
  const metresDown = (box.north - box.south) / canvas.height;
  return {
    canvas: cut,
    box: {
      west: box.west + left * metresAcross,
      east: box.west + (left + cut.width) * metresAcross,
      north: box.north - top * metresDown,
      south: box.north - (top + cut.height) * metresDown,
    },
  };
}

/**
 * The pieces drawn onto one canvas at the provider's own pixels — never stretched or sharpened,
 * which would also darken the provider's marks in the photograph — as one texture: one draw call
 * however many pieces the provider sent. `over`: the picture lies over a softer one, so its holes
 * and its outer part are see-through; else they take the ground's colour. `strip`: the share of
 * each image's foot that carries the provider's credit, left off; the pieces' boxes are the ground
 * without it (`StudioPicture`'s `laid`). `square`: the picture is cut to it, its edge sharp, never
 * faded (the ground plan's outermost picture in the top view, which shows the square whole).
 */
export async function groundPictureOf(
  pieces: readonly SkyPicturePiece[],
  page: string,
  over: boolean,
  strip: number,
  square: Box | null = null,
): Promise<GroundPicture | null> {
  // A piece that does not decode is left out: the rest of the picture still lies on the ground.
  const decoded = await Promise.allSettled(pieces.map((piece) => imageOf(piece.image)));
  const kept = pieces.flatMap((piece, at) => {
    const result = decoded[at];
    return result?.status === 'fulfilled' ? [{ piece, image: result.value }] : [];
  });
  const [firstKept] = kept;
  if (firstKept === undefined) return null;
  const { piece: first, image: firstImage } = firstKept;
  const west = Math.min(...pieces.map((piece) => piece.west));
  const east = Math.max(...pieces.map((piece) => piece.east));
  const south = Math.min(...pieces.map((piece) => piece.south));
  const north = Math.max(...pieces.map((piece) => piece.north));
  // The pieces are tiles of one grid: each lies at a whole column and row, at whole pixels — never
  // at a part of a pixel, where every pixel of it would be blended with its neighbour once more.
  const tileMetres = { across: first.east - first.west, along: first.north - first.south };
  const columns = Math.round((east - west) / tileMetres.across);
  const rows = Math.round((north - south) / tileMetres.along);
  const tilePx = Math.min(
    firstImage.naturalWidth,
    Math.floor(TEXTURE_MAX_PX / Math.max(columns, rows)),
  );
  // Each piece's own pixels above its credit strip, at the size it is drawn.
  const tileHighPx = Math.round(tilePx * (1 - Math.max(0, strip)));
  const width = columns * tilePx;
  const height = rows * tileHighPx;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context === null) return null;
  context.imageSmoothingQuality = 'high';
  for (const { piece, image } of kept) {
    const column = Math.round((piece.west - west) / tileMetres.across);
    const row = Math.round((north - piece.north) / tileMetres.along);
    const keptPx = Math.round(image.naturalHeight * (1 - Math.max(0, strip)));
    const at = [column * tilePx, row * tileHighPx] as const;
    context.drawImage(image, 0, 0, image.naturalWidth, keptPx, at[0], at[1], tilePx, tileHighPx);
  }
  const surround = surroundOf(canvas, page);
  if (surround === null) return null;
  const edge = surround.getStyle();
  if (!over) {
    // A piece that did not decode leaves a hole: it reads as the ground around the picture.
    context.globalCompositeOperation = 'destination-over';
    context.fillStyle = edge;
    context.fillRect(0, 0, width, height);
    context.globalCompositeOperation = 'source-over';
  }
  if (square === null) fadeEdges(context, edge, width, height, over);
  const laid =
    square === null
      ? { canvas, box: { west, east, south, north } }
      : cutTo(canvas, { west, east, south, north }, square);
  const texture = new CanvasTexture(laid.canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = ANISOTROPY;
  return { texture, edge: surround, ...laid.box };
}
