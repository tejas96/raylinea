import type { CoverPlace } from './drawing-cover';
import type { SteelLand } from './steel-ground';
import type { FactTold } from './weather-shown';

/** The coldest and the hottest air that a station near the site measured. */
interface AirTold {
  readonly lowC: number;
  readonly highC: number;
  readonly station: string;
  readonly km: number;
}

/** The facts of the weather that the papers of a design read, by the market's codes and by who measured them. */
export interface PlaceTold {
  readonly wind: FactTold<
    | { readonly bands: readonly { readonly ms: readonly number[] }[]; readonly code: string }
    | NoneOf<'needsDistrict'>
  >;
  readonly quake: FactTold<
    | { readonly zones: readonly { readonly zone: string }[]; readonly code: string }
    | NoneOf<'needsDistrict'>
  >;
  readonly heat: FactTold<AirTold | NoneOf<'none'>>;
  readonly sea: FactTold<{ readonly km: number } | { readonly moreThanKm: number }>;
}
type NoneOf<Why extends string> = { readonly [Of in Why]: true };

function saidOf<Value, Said>(
  told: FactTold<Value>,
  say: (value: Value) => Said | null,
): FactTold<Said> {
  if (told === null) return null;
  return told === 'unread' ? 'unread' : say(told as Value);
}

/** The place as the cover of the drawings names it, by the market's codes. */
export const coverPlaceOf = (
  { wind, quake, heat, sea }: PlaceTold,
  land: SteelLand | undefined,
  /** Within so many kilometres of the sea the panels and the bolts need more. */
  seaWithinKm: number,
): CoverPlace => ({
  wind: saidOf(wind, (value) => {
    const speeds = 'bands' in value ? value.bands.flatMap((band) => band.ms) : [];
    return speeds.length === 0 ? null : { low: Math.min(...speeds), high: Math.max(...speeds) };
  }),
  quake: saidOf(quake, (value) =>
    'zones' in value && value.zones.length > 0 ? value.zones.map(({ zone }) => zone) : null,
  ),
  land: land?.terrain ?? null,
  air: saidOf(heat, (value) =>
    'highC' in value ? { lowC: value.lowC, highC: value.highC } : null,
  ),
  bySea: saidOf(sea, (value) => 'km' in value && value.km <= seaWithinKm),
});
