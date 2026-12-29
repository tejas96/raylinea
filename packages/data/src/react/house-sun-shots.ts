import {
  type HouseSun,
  type RowShares,
  type ScanCasters,
  SUN_DAYS_READ,
  type SunPicture,
  sunOnRamp,
  sunPictureOf,
} from '@raylinea/domain';
import { type SceneLightView, sceneLightViewOf } from './sun-sky-view';

/** One picture of the sun on the panels: the colour of each panel, and the sun it is lit by. */
export interface SunShot {
  readonly picture: SunPicture;
  /** The sun of its hour; `null` for the year, which is lit as the other pictures of the house are. */
  readonly light: SceneLightView | null;
  /** Each panel's share of the sun, by its row and its place in it, and the same as places on the sun's colours. */
  readonly shares: RowShares;
  readonly tones: RowShares;
  /** What the scan sees throws its shadow in it too, as it does in the numbers. */
  readonly scan: ScanCasters | null;
}

const tonesOf = (shares: RowShares): RowShares =>
  new Map([...shares].map(([row, each]) => [row, each.map(sunOnRamp)]));

/** What each picture of the sun on a house is taken of. */
export function sunShotsOf({ year, hours, scan }: HouseSun): readonly SunShot[] {
  const shown = SUN_DAYS_READ.flatMap(({ end }) => hours.filter((hour) => hour.end === end));
  return [
    { picture: 'sun_year', light: null, shares: year, tones: tonesOf(year), scan: null },
    ...shown.map(({ end, hour, azimuthDeg, elevationDeg, shares }) => ({
      picture: sunPictureOf(end, hour),
      light: sceneLightViewOf({ azimuthDegrees: azimuthDeg, elevationDegrees: elevationDeg }),
      ...{ shares, tones: tonesOf(shares), scan },
    })),
  ];
}
