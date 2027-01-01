import { createHmac } from 'node:crypto';
import { type Coordinate, STATIC_SIDE_POINTS } from '@raylinea/domain';

const STATIC_MAPS = 'https://maps.googleapis.com/maps/api/staticmap';
/** Pictures are asked at twice the density: 640 points a side is 1,280 pixels. */
const SCALE = 2;

/** Google's URL signature: HMAC-SHA1 of the path and query under the decoded secret, URL-safe. */
function signatureOf(pathAndQuery: string, secret: string): string {
  const key = Buffer.from(secret.replaceAll('-', '+').replaceAll('_', '/'), 'base64');
  return createHmac('sha1', key)
    .update(pathAndQuery)
    .digest('base64')
    .replaceAll('+', '-')
    .replaceAll('/', '_');
}

/**
 * The address of Google's satellite Static picture centred on the pin at a zoom: 1,280 px a side
 * in JPEG — Google keeps this imagery as JPEG, so its PNG holds no more detail, only fewer colours
 * at eight times the bytes (measured in 7 Indian places). With a signing secret it is signed,
 * which Google's higher daily quota needs and which stops a copied key making pictures without
 * our signature. The key is in the address, so an address is never put in an error or a log.
 */
export function staticMapsAddressOf(
  pin: Coordinate,
  zoom: number,
  key: string,
  signingSecret: string | undefined,
): string {
  const query = new URLSearchParams({
    center: `${pin.latitude},${pin.longitude}`,
    zoom: String(zoom),
    size: `${STATIC_SIDE_POINTS}x${STATIC_SIDE_POINTS}`,
    scale: String(SCALE),
    maptype: 'satellite',
    format: 'jpg',
    key,
  });
  const address = `${STATIC_MAPS}?${query}`;
  if (signingSecret === undefined) return address;
  const signed = `${new URL(STATIC_MAPS).pathname}?${query}`;
  return `${address}&signature=${signatureOf(signed, signingSecret)}`;
}
