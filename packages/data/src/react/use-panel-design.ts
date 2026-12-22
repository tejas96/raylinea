'use client';
import type { SiteDataWire } from '@raylinea/contracts';
import type {
  Coordinate,
  FormatPack,
  Read,
  RoofFacts,
  SiteLineUp,
  StudioDocument,
} from '@raylinea/domain';
import { roofKindOf, roofsOn, sameBesideWiring } from '@raylinea/domain';
import type { PanelDesign, SiteGrids } from '@raylinea/domain/studio-kernel';
import { useMemo, useState } from 'react';
import { useSameData } from './same-data';
import type { PanelAsk } from './site-readers';
import { sunRoofsAt } from './site-surface';
import type { SunYieldRead } from './use-sun-yield';

/**
 * The design as the panel maths reads it (`T-M05-004`): its roofs and things, what a person keeps
 * free, the site's one shade model and the sun of the place. The panels themselves are left out, so
 * placing or moving a row keeps everything the worker has already made ready.
 */
export type PanelGround = Pick<PanelAsk, 'areas' | 'buildings' | 'design'>;

const NONE: readonly never[] = [];

/** The setups the rooms are read by: a stair room takes panels once a person asked for them there. */
function stairSetups(document: StudioDocument): readonly string[] {
  const rooms = new Set(
    document.roofs.filter((roof) => roofKindOf(roof) === 'stair_room').map((roof) => roof.id),
  );
  return (document.panels?.setups ?? NONE).filter(({ on }) => rooms.has(on)).map(({ on }) => on);
}

/**
 * Everything the rooms read of two states is the same. The rooms read nothing of the steel, and of the
 * wiring only the inverters that stand on a roof or on the ground.
 */
function sameGround(a: StudioDocument, b: StudioDocument): boolean {
  if (!sameBesideWiring(a, b, ['panels', 'steel'])) return false;
  const free = (one: StudioDocument) => one.panels?.keepFree ?? NONE;
  const safe = (one: StudioDocument) => {
    const { wayM, waysUp, lines, rods } = one.panels?.safety ?? {};
    const kinds = one.panels?.kinds ?? NONE;
    return [
      ...[wayM ?? null, waysUp ?? NONE, lines ?? NONE, rods ?? NONE, stairSetups(one), free(one)],
      // The rows that stay are read by the size of their own panel.
      ...kinds.map(({ id, spec }) => [id, spec]),
    ];
  };
  return JSON.stringify(safe(a)) === JSON.stringify(safe(b));
}

const withoutRows = (document: StudioDocument): StudioDocument =>
  document.panels === undefined
    ? document
    : { ...document, panels: { ...document.panels, rows: NONE } };

/** The design with no row on it: the same object while its roofs, its things and its free areas stay. */
function useBareDesign(document: StudioDocument | null): StudioDocument | null {
  const [kept, setKept] = useState(() =>
    document === null ? null : { of: document, bare: withoutRows(document) },
  );
  if (document === null) return null;
  if (kept !== null && (kept.of === document || sameGround(kept.of, document))) return kept.bare;
  const next = { of: document, bare: withoutRows(document) };
  setKept(next);
  return next.bare;
}

/** `null` while the Panels step is not in hand, or what it stands on is still being read. */
export function usePanelDesign(input: {
  readonly here: boolean;
  readonly document: StudioDocument | null;
  readonly facts: RoofFacts;
  readonly formats: FormatPack;
  readonly pin: Coordinate | null;
  readonly site: {
    readonly read: Read<SiteDataWire>;
    readonly grids: SiteGrids | null;
    readonly lineUp: SiteLineUp;
  };
  readonly sun: SunYieldRead;
}): PanelGround | null {
  const { here, facts, formats, site, sun } = input;
  const bare = useBareDesign(here ? input.document : null);
  const pin = useSameData(
    input.pin === null ? null : { latitude: input.pin.latitude, longitude: input.pin.longitude },
  );
  const lineUp = useSameData(site.lineUp);
  const { best = null, planes = null } = sun.value ?? {};
  // A place read for the first time answers its planes later, and a call that fails is asked again: the
  // layout waits for neither.
  const waits = site.read.kind === 'loading' || sun.first;
  const data = site.read.kind === 'ready' ? site.read.value : null;
  const { grids } = site;
  const [year] = useState(() => new Date().getFullYear());
  return useMemo(() => {
    if (bare === null || pin === null || waits || bare.roofs.length === 0) return null;
    const scanned = data !== null && grids !== null && data.areas.length > 0;
    const straight = scanned ? roofsOn(bare, 'straight_down') : null;
    const design: PanelDesign = {
      document: bare,
      facts,
      panel: formats.panels,
      place: pin,
      year,
      sun: { best, planes },
      drawn: scanned ? sunRoofsAt(bare, straight, facts, pin.latitude, lineUp, grids) : null,
      far: data?.farHorizon ?? null,
      skyShare: data?.skyShare,
    };
    return { areas: data?.areas ?? NO_AREAS, buildings: data?.buildings ?? NO_BUILDINGS, design };
  }, [bare, pin, waits, data, grids, facts, formats, year, best, planes, lineUp]);
}

const NO_AREAS: SiteDataWire['areas'] = [];
const NO_BUILDINGS: SiteDataWire['buildings'] = [];
