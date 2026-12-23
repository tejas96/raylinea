'use client';
import type { SiteDataWire } from '@raylinea/contracts';
import { type Coordinate, linedUp, roofsBox, sunlightOnStreet } from '@raylinea/domain';
import { roofCellsOf, type SiteGrids, streetBoxOf } from '@raylinea/domain/studio-kernel';
import { useEffect, useState } from 'react';
import type { SiteReaders } from './site-readers';
import type { StreetSunlight } from './street-sunlight-view';
import type { SunRoofs } from './use-site-sunlight';

/** A band of rows per ask: the street fills in a band at a time, never in one long wait. */
const BAND_ROWS = 16;
/** A street with no cell: nothing to work. */
const EMPTY_BOX = { west: 0, south: 0, cellM: 1, cols: 0, rows: 0 } as const;
/** Numbers each street ask, so a worker builds the shade model once for all its bands. */
let asked = 0;

/**
 * Sunlight on the street's roofs (S2.6; the LiDAR board, L3, L29): only the cells a
 * building's outline of the site data or a drawn roof touches are worked, band by band. A small
 * device works the drawn roofs alone and says so; a place with no outlines colours the drawn roofs.
 */
export function useStreetSunlight(input: {
  readonly on: boolean;
  readonly data: SiteDataWire | null;
  readonly grids: SiteGrids | null;
  /** The drawn roofs as the model reads them; `null` with no design. One object per design. */
  readonly drawn: SunRoofs | null;
  readonly pin: Coordinate | null;
  readonly readers: Pick<SiteReaders, 'street' | 'device'>;
}): StreetSunlight | null {
  const [street, setStreet] = useState<StreetSunlight | null>(null);
  const { on, data, grids, drawn, pin, readers } = input;
  useEffect(() => {
    if (!on || data === null || grids === null || drawn === null || pin === null) return;
    const roofsOnly = !sunlightOnStreet(readers.device);
    const scan = grids.areas.flatMap((area) => [area.grid, area.surround]);
    const mine = drawn.roofs.map((roof) => roof.corners);
    // A small device colours the drawn roofs alone: with none drawn, there is nothing to work, and
    // what an earlier design coloured goes (R22).
    const found = roofsOnly
      ? mine.length === 0
        ? null
        : streetBoxOf(scan, roofsBox(drawn.roofs))
      : streetBoxOf(scan, null);
    if (found === null) {
      // Nothing to work: settled at once, empty, so the key never waits for nothing (review #6).
      setStreet((now) =>
        now !== null && now.box.rows === 0 && now.roofsOnly === roofsOnly
          ? now
          : { box: { ...EMPTY_BOX }, shares: new Float32Array(0), rowsDone: 0, roofsOnly },
      );
      return;
    }
    // The scan's grids and the site's outlines stand where the map is lined up, as the shade
    // model's ground does; the drawn roofs are on the design's ground already.
    const shift = roofsOnly ? { east: 0, north: 0 } : drawn.lineUp;
    const box = { ...found, west: found.west + shift.east, south: found.south + shift.north };
    const outlines = roofsOnly
      ? mine
      : [
          ...data.buildings.map((building) =>
            building.outline.map((point) => linedUp(point, drawn.lineUp)),
          ),
          ...mine,
        ];
    const cells = roofCellsOf(box, outlines);
    asked += 1;
    const ask = asked;
    const shares = new Float32Array(box.cols * box.rows).fill(Number.NaN);
    let live = true;
    const work = async () => {
      for (let fromRow = 0; fromRow < box.rows; fromRow += BAND_ROWS) {
        const rows = Math.min(BAND_ROWS, box.rows - fromRow);
        const band = await readers.street({
          ...drawn,
          areas: data.areas,
          buildings: data.buildings,
          far: data.farHorizon,
          skyShare: data.skyShare,
          place: pin,
          year: new Date().getUTCFullYear(),
          box,
          fromRow,
          rows,
          cells,
          drawn: ask,
        });
        if (!live || band === null) return;
        shares.set(band.shares, fromRow * box.cols);
        setStreet({ box, shares, rowsDone: fromRow + rows, roofsOnly });
      }
    };
    void work();
    return () => {
      live = false;
    };
  }, [on, data, grids, drawn, pin, readers]);
  return on ? street : null;
}
