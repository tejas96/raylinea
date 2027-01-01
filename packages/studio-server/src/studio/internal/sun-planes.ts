import type { EnergyPlane, SunYieldWire } from '@raylinea/contracts';
import { type Coordinate, ENERGY_DATABASES } from '@raylinea/domain';
import { ENERGY_PLANE_FACINGS_DEG, ENERGY_PLANE_TILTS_DEG } from '@raylinea/domain/server';
import type { KeptPlane } from '../../proposals/proposals.public';
import { toHundredth } from './hundredth';

/** The level plane, which looks no way: it is asked and kept at 0. */
const LEVEL = { tiltDeg: 0, facingDeg: 0 };
/** Every plane a place is asked for beside its best one. */
const PLANES = [
  LEVEL,
  ...ENERGY_PLANE_TILTS_DEG.flatMap((tiltDeg) =>
    ENERGY_PLANE_FACINGS_DEG.map((facingDeg) => ({ tiltDeg, facingDeg })),
  ),
];

/**
 * The point a pin's planes are asked and kept at: a hundredth of a degree, about a
 * kilometre. The exact pin is never sent for them.
 */
export function planePlaceOf(pin: Coordinate): Coordinate {
  // `+ 0` turns -0 into 0, so a place has one key.
  return {
    latitude: toHundredth(pin.latitude) + 0,
    longitude: toHundredth(pin.longitude) + 0,
  };
}

const keyOf = (plane: { readonly tiltDeg: number; readonly facingDeg: number }) =>
  `${plane.tiltDeg}:${plane.facingDeg}`;

export interface PlanesRead {
  /** The best plane, as soon as it is kept. */
  readonly best: KeptPlane | null;
  /** Every plane, once all are kept; `null` until then. */
  readonly planes: SunYieldWire['planes'];
  /** The planes still to ask, the best one first. */
  readonly missing: readonly EnergyPlane[];
}

/**
 * What a place's kept planes say. Planes are read against each other, so only those of one database
 * count: the one that holds most of them.
 */
export function planesRead(kept: readonly KeptPlane[]): PlanesRead {
  const reads = ENERGY_DATABASES.map((database) => {
    const own = kept.filter((plane) => plane.database === database);
    const best = own.find((plane) => plane.best) ?? null;
    const at = new Map(
      own.filter((plane) => !plane.best).map((plane) => [keyOf(plane), plane.kwhPerKwp]),
    );
    const missing: EnergyPlane[] = PLANES.filter((plane) => !at.has(keyOf(plane)));
    if (best === null) missing.unshift('best');
    return { best, at, missing };
  });
  const { best, at, missing } = reads.reduce((most, each) =>
    each.missing.length < most.missing.length ? each : most,
  );
  if (missing.length > 0) return { best, planes: null, missing };
  const kwhAt = (tiltDeg: number, facingDeg: number) => at.get(keyOf({ tiltDeg, facingDeg })) ?? 0;
  return {
    best,
    planes: {
      tiltsDeg: [LEVEL.tiltDeg, ...ENERGY_PLANE_TILTS_DEG],
      facingsDeg: [...ENERGY_PLANE_FACINGS_DEG],
      kwhPerKwp: [
        // A level plane's one figure stands for every direction.
        ENERGY_PLANE_FACINGS_DEG.map(() => kwhAt(LEVEL.tiltDeg, LEVEL.facingDeg)),
        ...ENERGY_PLANE_TILTS_DEG.map((tiltDeg) =>
          ENERGY_PLANE_FACINGS_DEG.map((facingDeg) => kwhAt(tiltDeg, facingDeg)),
        ),
      ],
    },
    missing,
  };
}
