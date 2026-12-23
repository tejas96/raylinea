import { createHmac } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { GoogleSkyPictureSource } from '../../src/modules/studio/internal/sky-picture-source.google';

/**
 * The sky picture is two Google Static Maps pictures round the pin, asked side by
 * side: zoom 20 is the sharp centre — measured in 4 Indian cities at 3–6× the fine detail of zoom 19
 * enlarged — and zoom 18 the surround, four times its side: a big site shows whole, as Reslink's
 * one zoom 18 picture does. Both 1,280 px a side, JPEG. Where Google holds no picture it answers 200
 * with a small grey one, so a picture under 40 KB is not covered. Where zoom 20 is missing, zoom 19
 * is the sharp centre.
 */

const OK = 200;
const SERVER_ERROR = 500;
const KEY = 'server-key';
const SANGLI = { latitude: 16.836668, longitude: 74.596606 };
const EQUATOR_M_PER_PX_AT_ZOOM_0 = 156_543.033_92;
const HALF_TURN_DEGREES = 180;
const RADIANS = Math.PI / HALF_TURN_DEGREES;
/** Half of the 640 a side Google draws the picture at before `scale` doubles it. */
const HALF_SIDE_PX = 320;
/** The pixels a side of the picture as it arrives. */
const PICTURE_PX = 1_280;
/** Decimal places of a metre that a tenth of a millimetre needs. */
const DIGITS_OF_A_TENTH_MM = 4;
const Z20 = 20;
const Z19 = 19;
const Z18 = 18;
const Z17 = 17;
/** The ground each way at Sangli at zooms 19 and 18, worked out by hand from the formula below. */
const SANGLI_HALF_AT_19_M = 91.45;
const SANGLI_HALF_AT_18_M = 182.9;
const FULL = 40_000;
const JUST_UNDER = 39_999;
const SHARP_PICTURE = 210_000;
const REAL_PICTURE = 250_000;
/** Google's own grey "no imagery" pictures, as measured. */
const GREY = 14_073;
const GREY_WITH_CREDIT = 17_217;
/** Half the picture's side in metres at a zoom: 320 of Google's 256-a-tile pixels each way. */
const halfSide = (zoom: number, latitude: number) =>
  (HALF_SIDE_PX * EQUATOR_M_PER_PX_AT_ZOOM_0 * Math.cos(latitude * RADIANS)) / 2 ** zoom;
const perPixel = (zoom: number) => (2 * halfSide(zoom, SANGLI.latitude)) / PICTURE_PX;

const asked: URL[] = [];
const zoomsAsked = () => asked.map((url) => Number(url.searchParams.get('zoom'))).sort();

/** Google's answer at each zoom: its byte count, or a status it fails with. */
function googleAnswering(byZoom: Record<number, number | { status: number }>) {
  asked.length = 0;
  vi.stubGlobal(
    'fetch',
    vi.fn(async (address: string) => {
      const url = new URL(address);
      asked.push(url);
      const answer = byZoom[Number(url.searchParams.get('zoom'))] ?? 0;
      if (typeof answer !== 'number') return new Response('refused', { status: answer.status });
      return new Response(new Uint8Array(answer), {
        status: OK,
        headers: { 'content-type': 'image/jpeg' },
      });
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('the sky picture is a sharp zoom 20 centre over a zoom 18 surround', () => {
  it('asks zoom 20 and zoom 18, each 640 a side at scale 2, satellite, JPEG, centred on the pin', async () => {
    googleAnswering({ [Z20]: SHARP_PICTURE, [Z18]: REAL_PICTURE });
    await new GoogleSkyPictureSource(KEY).pictureAt(SANGLI);
    expect(zoomsAsked()).toEqual([Z18, Z20]);
    for (const url of asked) {
      expect(`${url.origin}${url.pathname}`).toBe('https://maps.googleapis.com/maps/api/staticmap');
      expect(Object.fromEntries(url.searchParams)).toMatchObject({
        center: '16.836668,74.596606',
        size: '640x640',
        scale: '2',
        maptype: 'satellite',
        format: 'jpg',
        key: KEY,
      });
    }
  });

  it('zoom 20 is the sharp piece about 46 m each way; zoom 18 the surround about 183 m each way', async () => {
    googleAnswering({ [Z20]: SHARP_PICTURE, [Z18]: REAL_PICTURE });
    const picture = await new GoogleSkyPictureSource(KEY).pictureAt(SANGLI);
    expect(picture?.credit).toBe('Imagery © Google');
    const [sharp] = picture?.pieces ?? [];
    const [wide] = picture?.around ?? [];
    expect(picture?.pieces).toHaveLength(1);
    expect(picture?.around).toHaveLength(1);
    expect(sharp?.bytes.length).toBe(SHARP_PICTURE);
    expect(wide?.bytes.length).toBe(REAL_PICTURE);
    expect(sharp?.mediaType).toBe('image/jpeg');
    expect(halfSide(Z19, SANGLI.latitude)).toBeCloseTo(SANGLI_HALF_AT_19_M, 1);
    expect(halfSide(Z18, SANGLI.latitude)).toBeCloseTo(SANGLI_HALF_AT_18_M, 1);
    for (const [piece, zoom] of [
      [sharp, Z20],
      [wide, Z18],
    ] as const) {
      const half = halfSide(zoom, SANGLI.latitude);
      for (const side of [piece?.east, piece?.north]) expect(side).toBeCloseTo(half, 0);
      for (const side of [piece?.west, piece?.south]) expect(side).toBeCloseTo(-half, 0);
    }
    // Each pixel of the 1,280 a side covers the side's share of the ground.
    expect(picture?.metresPerPixel).toBeCloseTo(perPixel(Z20), DIGITS_OF_A_TENTH_MM);
    expect(picture?.aroundMetresPerPixel).toBeCloseTo(perPixel(Z18), DIGITS_OF_A_TENTH_MM);
  });

  it.each([
    ['grey', GREY],
    ['refused', { status: SERVER_ERROR }],
  ])(
    'no zoom 20 (%s): zoom 19 is the sharp centre, still over the zoom 18 surround',
    async (_case, answer) => {
      googleAnswering({ [Z20]: answer, [Z19]: SHARP_PICTURE, [Z18]: REAL_PICTURE });
      const picture = await new GoogleSkyPictureSource(KEY).pictureAt(SANGLI);
      expect(zoomsAsked()).toEqual([Z18, Z19, Z20]);
      expect(picture?.pieces[0]?.bytes.length).toBe(SHARP_PICTURE);
      expect(picture?.pieces[0]?.east).toBeCloseTo(halfSide(Z19, SANGLI.latitude), 0);
      expect(picture?.metresPerPixel).toBeCloseTo(perPixel(Z19), DIGITS_OF_A_TENTH_MM);
      expect(picture?.around[0]?.bytes.length).toBe(REAL_PICTURE);
      expect(picture?.aroundMetresPerPixel).toBeCloseTo(perPixel(Z18), DIGITS_OF_A_TENTH_MM);
    },
  );

  it.each([
    ['grey', GREY],
    ['refused', { status: SERVER_ERROR }],
  ])('no zoom 20 nor 19 (%s): zoom 18 alone, as the sharp piece', async (_case, answer) => {
    googleAnswering({ [Z20]: GREY, [Z19]: answer, [Z18]: REAL_PICTURE });
    const picture = await new GoogleSkyPictureSource(KEY).pictureAt(SANGLI);
    expect(picture?.pieces[0]?.bytes.length).toBe(REAL_PICTURE);
    expect(picture?.metresPerPixel).toBeCloseTo(perPixel(Z18), DIGITS_OF_A_TENTH_MM);
    expect(picture?.around).toEqual([]);
    expect(picture?.aroundMetresPerPixel).toBeNull();
  });

  it.each([
    ['grey', GREY],
    ['refused', { status: SERVER_ERROR }],
  ])(
    'a zoom 18 answer that is %s still shows zoom 20 alone, with no third ask',
    async (_case, answer) => {
      googleAnswering({ [Z20]: SHARP_PICTURE, [Z18]: answer });
      const picture = await new GoogleSkyPictureSource(KEY).pictureAt(SANGLI);
      expect(zoomsAsked()).toEqual([Z18, Z20]);
      expect(picture?.pieces[0]?.bytes.length).toBe(SHARP_PICTURE);
      expect(picture?.around).toEqual([]);
      expect(picture?.aroundMetresPerPixel).toBeNull();
      expect(picture?.metresPerPixel).toBeCloseTo(perPixel(Z20), DIGITS_OF_A_TENTH_MM);
    },
  );

  it.each([
    [
      'grey at 20, 19 and 18 drops to 17',
      { [Z20]: GREY, [Z19]: GREY_WITH_CREDIT, [Z18]: JUST_UNDER, [Z17]: FULL },
    ],
    [
      'zoom 20 refused, 19 and 18 grey, drops to 17',
      { [Z20]: { status: SERVER_ERROR }, [Z19]: GREY, [Z18]: GREY, [Z17]: REAL_PICTURE },
    ],
  ])('%s', async (_case, byZoom) => {
    googleAnswering(byZoom);
    const picture = await new GoogleSkyPictureSource(KEY).pictureAt(SANGLI);
    expect(zoomsAsked()).toEqual([Z17, Z18, Z19, Z20]);
    expect(picture?.pieces[0]?.east).toBeCloseTo(halfSide(Z17, SANGLI.latitude), 0);
    expect(picture?.around).toEqual([]);
  });

  it('a zoom 18 ask refused at a place with no zoom 20 nor 19 is asked again before zoom 17', async () => {
    let refused = false;
    asked.length = 0;
    vi.stubGlobal(
      'fetch',
      vi.fn(async (address: string) => {
        const url = new URL(address);
        asked.push(url);
        const zoom = Number(url.searchParams.get('zoom'));
        // Google fails the first zoom 18 ask only, as a brief timeout does.
        if (zoom === Z18 && !refused) {
          refused = true;
          return new Response('refused', { status: SERVER_ERROR });
        }
        const bytes = zoom === Z18 ? REAL_PICTURE : GREY;
        return new Response(new Uint8Array(bytes), { status: OK });
      }),
    );
    const picture = await new GoogleSkyPictureSource(KEY).pictureAt(SANGLI);
    expect(picture?.pieces[0]?.east).toBeCloseTo(halfSide(Z18, SANGLI.latitude), 0);
    expect(asked.map((url) => Number(url.searchParams.get('zoom')))).not.toContain(Z17);
  });

  it('grey at every zoom is a place Google does not cover', async () => {
    googleAnswering({ [Z20]: GREY, [Z19]: GREY, [Z18]: GREY, [Z17]: GREY });
    expect(await new GoogleSkyPictureSource(KEY).pictureAt(SANGLI)).toBeNull();
    expect(asked).toHaveLength([Z20, Z19, Z18, Z17].length);
  });

  it('both first asks refused rejects, asks nothing more, and its message never carries the key', async () => {
    googleAnswering({ [Z20]: { status: SERVER_ERROR }, [Z18]: { status: SERVER_ERROR } });
    const asking = new GoogleSkyPictureSource(KEY).pictureAt(SANGLI);
    await expect(asking).rejects.toThrow('500');
    await expect(asking).rejects.not.toThrow(KEY);
    expect(zoomsAsked()).toEqual([Z18, Z20]);
  });
});

describe('a signing secret signs every ask', () => {
  // A secret has Google's shape — URL-safe base64 of the HMAC key — made here, so no key is written.
  const SECRET = Buffer.from('a test signing key').toString('base64url');

  it("signs each ask's path and query, keyed by the decoded secret, in URL-safe base64", async () => {
    googleAnswering({ [Z20]: SHARP_PICTURE, [Z18]: REAL_PICTURE });
    await new GoogleSkyPictureSource(KEY, SECRET).pictureAt(SANGLI);
    expect(asked).toHaveLength(2);
    for (const url of asked) {
      const signature = url.searchParams.get('signature');
      const signed = `${url.pathname}?${url.search.slice(1).replace(/&signature=[^&]*$/, '')}`;
      const expected = createHmac(
        'sha1',
        Buffer.from(SECRET.replaceAll('-', '+').replaceAll('_', '/'), 'base64'),
      )
        .update(signed)
        .digest('base64')
        .replaceAll('+', '-')
        .replaceAll('/', '_');
      expect(signature).toBe(expected);
      expect(url.search.endsWith(`&signature=${expected}`)).toBe(true);
    }
  });

  it('without a secret no ask carries a signature', async () => {
    googleAnswering({ [Z20]: SHARP_PICTURE, [Z18]: REAL_PICTURE });
    await new GoogleSkyPictureSource(KEY).pictureAt(SANGLI);
    for (const url of asked) expect(url.searchParams.has('signature')).toBe(false);
  });
});
