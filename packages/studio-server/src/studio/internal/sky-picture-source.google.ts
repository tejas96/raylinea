import { type Coordinate, staticPictureOf } from '@raylinea/domain';
import type { SkyPictureSource, SourcePicture } from './sky-picture-source';
import { staticMapsAddressOf } from './static-maps-address';

/**
 * The sharp centre's zoom. At 1,280 px a side it covers about 91 m, with 3–6× the fine detail of
 * zoom 19 enlarged (measured in Sangli, Pune, Delhi and Bengaluru): the same picture Reslink shows.
 */
const ZOOM_SHARP = 20;
/** The sharp centre where Google holds no zoom 20: the next sharpest, asked only then. */
const ZOOM_SHARP_NEXT = 19;
/**
 * The surround's zoom: about 366 m a side, four times the sharp centre's, so a big site — a
 * factory's sheds, a school — shows whole, as Reslink's one zoom 18 picture does.
 */
const ZOOM_SURROUND = 18;
/** The coarsest zoom tried where Google holds no sharper picture: still a street's houses. */
const ZOOM_COARSEST = 17;
/**
 * Where Google holds no picture it answers 200 with a flat grey one of 14–18 KB; the barest real
 * picture measured (mountain rock, Ladakh) was 80 KB. Under this, the zoom is not covered.
 */
const NO_IMAGERY_BYTES = 40_000;
const TIMEOUT_MS = 8_000;

/** One zoom's answer: its bytes where Google holds a picture there, `null` where it holds none. */
type ZoomAnswer = Buffer | null;

/**
 * Google's satellite picture as two Static Maps pictures round the pin, on the api's server key,
 * asked side by side: zoom 20 the sharp centre, zoom 18 the surround — each 1,280 px a side in
 * JPEG; Google keeps this imagery as JPEG, so its PNG holds no more detail, only fewer colours at
 * eight times the bytes (measured in 7 Indian places). Where zoom 20 is missing, zoom 19 is asked
 * for the centre; where one picture is missing the other shows alone; where none is, coarser zooms
 * are tried in turn (`staticMapsAddressOf`: the key is in the address, which is never logged). It
 * is the studio's fallback where the ground plan (`GoogleSkyGroundSource`) cannot be drawn, and
 * its pictures are fetched for the one opening that asked and handed on, never kept. The pictures of
 * a design's house, taken over them for its proposal, are kept: a proposal that was sent shows them.
 */
export class GoogleSkyPictureSource implements SkyPictureSource {
  readonly setUp = true;

  constructor(
    private readonly key: string,
    private readonly signingSecret?: string,
  ) {}

  /** One zoom's picture; rejects when Google does not answer, without the key in its message. */
  private async answerAt(pin: Coordinate, zoom: number): Promise<ZoomAnswer> {
    const address = staticMapsAddressOf(pin, zoom, this.key, this.signingSecret);
    // biome-ignore lint/style/noRestrictedGlobals: the ban is on calling OUR wire, which is packages/data's; this is an outbound call to the map service and no typed client exists for it
    const answer = await fetch(address, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!answer.ok) throw new Error(`Static Maps answered ${answer.status}`);
    const bytes = Buffer.from(await answer.arrayBuffer());
    return bytes.length < NO_IMAGERY_BYTES ? null : bytes;
  }

  async pictureAt(pin: Coordinate): Promise<SourcePicture | null> {
    const [sharp, surround] = await Promise.allSettled([
      this.answerAt(pin, ZOOM_SHARP),
      this.answerAt(pin, ZOOM_SURROUND),
    ]);
    const sharpBytes = sharp.status === 'fulfilled' ? sharp.value : null;
    const wide =
      surround.status === 'fulfilled' && surround.value !== null
        ? { bytes: surround.value, zoom: ZOOM_SURROUND }
        : null;
    if (sharpBytes !== null) return pictureOf(pin, { bytes: sharpBytes, zoom: ZOOM_SHARP }, wide);
    // Both refused is Google not answering: nothing more is asked.
    if (sharp.status === 'rejected' && surround.status === 'rejected') throw sharp.reason;
    // No zoom 20 here: zoom 19 is the sharpest centre there may be.
    const next = await this.answerAt(pin, ZOOM_SHARP_NEXT).catch(() => null);
    if (next !== null) return pictureOf(pin, { bytes: next, zoom: ZOOM_SHARP_NEXT }, wide);
    if (wide !== null) return pictureOf(pin, wide, null);
    // Grey at every zoom so far: coarser zooms, in turn — from zoom 18 again where its ask failed.
    const coarsest = surround.status === 'rejected' ? ZOOM_SURROUND : ZOOM_SURROUND - 1;
    for (let zoom = coarsest; zoom >= ZOOM_COARSEST; zoom -= 1) {
      const bytes = await this.answerAt(pin, zoom);
      if (bytes !== null) return pictureOf(pin, { bytes, zoom }, null);
    }
    return null;
  }
}

/** A picture's ground in metres from the pin, and the ground one of its pixels covers. */
function laidAt(pin: Coordinate, { bytes, zoom }: { bytes: Buffer; zoom: number }) {
  const { box, metresPerPixel } = staticPictureOf(pin, zoom);
  return { piece: { bytes, mediaType: 'image/jpeg' as const, ...box }, metresPerPixel };
}

/** The sharp picture, with the surround round it where there is one. */
function pictureOf(
  pin: Coordinate,
  sharp: { bytes: Buffer; zoom: number },
  surround: { bytes: Buffer; zoom: number } | null,
): SourcePicture {
  const centre = laidAt(pin, sharp);
  const round = surround === null ? null : laidAt(pin, surround);
  return {
    source: 'google',
    // Static Maps burns its logo and imagery owners into each picture's foot, which the studio
    // cuts off as it lays the pictures (domain's `creditStripOf`): the chip carries the credit.
    credit: 'Imagery © Google',
    metresPerPixel: centre.metresPerPixel,
    takenOn: null,
    pieces: [centre.piece],
    around: round === null ? [] : [round.piece],
    aroundMetresPerPixel: round?.metresPerPixel ?? null,
  };
}
