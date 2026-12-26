import {
  type EdgeStripRule,
  filledCells,
  type GroundPoint,
  objectKindOf,
  objectsOf,
  type PanelRow,
  panelCorners,
  panelSizeOf,
  pointInside,
  type Roof,
  type RoofFacts,
  type RoofScene,
  readyOfRow,
  rowCorners,
  rowLayOf,
  type SteelWalk,
  type StudioDocument,
  tableNumbersOf,
  type WalkCount,
  type WalkGuard,
  type WalkId,
  type WalkLeg,
  type WalkLookSite,
  type WalkRoof,
  type WalkRow,
  type WalkSite,
  type WalkThing,
  type WalkUp,
  type WalkwayBuild,
  walkCarriersOf,
  walkedUnder,
} from '@raylinea/domain';
import {
  edgeStripWidthOf,
  objectSolidGround,
  type RoofsWorked,
  rodFootOf,
  type SteelMade,
  type SteelRoofSite,
  skyEdgesOn,
  steelSiteOf,
  waysOnto,
} from '@raylinea/domain/studio-kernel';
import { legsOf } from './steel-legs-of';

/**
 * The design's roofs as a walkway meets them, built once while the walkways are open:
 * each roof's outline, open edges, material and slope from the steel maker's own reading of it, its rows seen
 * from above with every panel, what stands on it, where people come up, and the legs of its steel.
 */

const toGround = ([east, north]: readonly [number, number]): GroundPoint => ({ east, north });

/** What a roof is and how it leans, as the ways a walkway may lie on it are read. */
const lookOf = (roof: Roof, site: SteelRoofSite) => ({
  id: roof.id,
  material: site.material,
  slopeDeg: site.shape === 'flat' ? 0 : (roof.slope?.degrees ?? 0),
});

function roofsOf(input: SiteInput, sites: readonly SteelRoofSite[]): WalkRoof[] {
  const { document } = input;
  const objects = objectsOf(document);
  return document.roofs.map((roof, index): WalkRoof => {
    const site = sites[index] as SteelRoofSite;
    // A skylight in the roof breaks under a foot as the sheet itself does.
    const skylights = site.keepOff
      .filter(
        (off) =>
          off.id !== undefined &&
          objects.some((one) => one.id === off.id && objectKindOf(one.kind) === 'skylight'),
      )
      .map((off) => off.ring.map(toGround));
    const drawn = site.floors.flatMap((floor) => floor.fragile ?? []);
    return {
      ...lookOf(roof, site),
      ring: site.ring.map(toGround),
      edges: skyEdgesOn(input, index),
      wallIn: site.sideIn,
      shape: site.shape,
      upM: site.wallM,
      fragile: [...drawn, ...skylights],
      // The windy strip along the roof's own sides, as the steel's zones read it.
      stripM: edgeStripWidthOf(site.ring, site.wallM, input.edgeStrip),
    };
  });
}

/** Each row of a known kind with its number and how it lies: a row of an unknown kind is left out. */
function rowsLaidOf(document: StudioDocument) {
  const panels = document.panels;
  if (panels === undefined) return [];
  const numbers = tableNumbersOf(document);
  return panels.rows.flatMap((row, i) => {
    const kind = panels.kinds.find((one) => one.id === row.kind);
    const size = kind === undefined ? null : panelSizeOf(kind.spec, row.way);
    return size === null
      ? []
      : [{ row, number: numbers.get(row.id) ?? i + 1, lay: rowLayOf(row, size) }];
  });
}

/** Whether each row is one people walk under, or its low edge stands past the market's tall height. */
function tallIn({ document, tallLowM }: LookInput): (row: PanelRow) => boolean {
  const readyOf = readyOfRow(document);
  return (row) => row.low.metres >= tallLowM || walkedUnder(row.hold, row.low.metres, readyOf(row));
}

function rowsOf(input: SiteInput): WalkRow[] {
  const tall = tallIn(input);
  return rowsLaidOf(input.document).map(({ row, number, lay }): WalkRow => {
    const lowM = row.low.metres;
    return {
      id: row.id,
      number,
      on: row.on,
      ring: rowCorners(row, lay),
      lowM,
      topM: lowM + lay.riseM,
      tall: tall(row),
      panels: filledCells(row).map((cell) => panelCorners(row, lay, cell)),
    };
  });
}

/** What stands on each roof that a walkway keeps off: things, a person's free areas, rods. */
function thingsOf(document: StudioDocument, sites: readonly SteelRoofSite[]): WalkThing[] {
  const rods = document.panels?.safety.rods ?? [];
  const objects = new Map(objectsOf(document).map((one) => [one.id, one]));
  return sites.flatMap((site, index) => {
    const on = document.roofs[index]?.id;
    if (on === undefined) return [];
    return site.keepOff
      .filter((off) => off.why === 'thing' || off.why === 'opening' || off.why === 'keep_free')
      .filter((off) => off.apart === undefined)
      .map((off): WalkThing => {
        const object = objects.get(off.id ?? '');
        return {
          ...{ on, ring: off.ring.map(toGround) },
          ...(object && {
            is: {
              by: 'object',
              kind: objectKindOf(object.kind),
              solid: objectSolidGround(object),
              topM: object.height.metres,
            },
          }),
        };
      })
      .concat(
        rods.flatMap((rod, i) =>
          rod.on === on
            ? [
                {
                  ...{ on, ring: rodFootOf(rod.at) },
                  is: { by: 'rod', rod: rods.length > 1 ? i + 1 : null } as const,
                },
              ]
            : [],
        ),
      );
  });
}

/**
 * Where people come onto each roof, as the Panels step reads it (`waysOnto`): out of a hatch or a stair
 * room's door, or up at an edge a person marked. A floor walked across from the roof beside it starts no
 * way in: a walkway stays on its own roof.
 */
function upsOf({ document, facts, worked }: SiteInput): WalkUp[] {
  return document.roofs.flatMap((roof, index) =>
    waysOnto({ document, facts, worked }, index)
      .filter((way) => way.by !== 'floor')
      .map((way) => ({ on: roof.id, at: way.at, door: way.by === 'door' })),
  );
}

/**
 * Each leg of the design's steel, on the roof its row stands on, with its bar in the maker's answer: a
 * walkway's count reads the legs, and the weight on a foot the bar, in the one order.
 */
export function steelLegsOn(
  document: StudioDocument,
  made: SteelMade | null,
): readonly { readonly leg: WalkLeg; readonly bar: number }[] {
  if (made === null) return [];
  const onOf = new Map((document.panels?.rows ?? []).map((row) => [row.id, row.on]));
  return made.rows.flatMap((row) => {
    const on = row.rows.map((id) => onOf.get(id)).find((one) => one !== undefined);
    if (on === undefined) return [];
    return legsOf(made, row).map((leg) => ({
      leg: { on, at: { east: leg.base[0], north: leg.base[1] }, topM: leg.top[2] - leg.floor[2] },
      bar: leg.bar,
    }));
  });
}

/**
 * The kilos each raised walkway puts on the legs that carry it, by the leg's bar: its own weight shared
 * by its carriers, as its count says, added on those legs' feet.
 */
export function walkLoadsOf(
  walks: readonly SteelWalk[],
  counts: ReadonlyMap<WalkId, WalkCount>,
  document: StudioDocument,
  made: SteelMade | null,
): ReadonlyMap<number, number> {
  const loads = new Map<number, number>();
  const legs = steelLegsOn(document, made);
  const all = legs.map((one) => one.leg);
  for (const walk of walks) {
    const kg = counts.get(walk.id)?.legKg ?? null;
    if (kg === null) continue;
    for (const i of walkCarriersOf(walk, all)) {
      const bar = legs[i]?.bar;
      if (bar !== undefined) loads.set(bar, (loads.get(bar) ?? 0) + kg);
    }
  }
  return loads;
}

/** What says how the walkways are offered: the roofs as the steel reads them, and the rows. */
interface LookInput {
  readonly document: StudioDocument;
  readonly facts: RoofFacts;
  readonly tallLowM: WalkwayBuild['tallLowM'];
}

interface SiteInput extends LookInput {
  readonly edgeStrip: EdgeStripRule | null;
  readonly worked: RoofsWorked;
  readonly made: SteelMade | null;
}

/**
 * What each roof is and each row's roof and height alone: enough to say how the walkways are offered,
 * without the edges, the panels, the legs and the ways up a whole site reads.
 */
export function walkLookSiteOf(input: LookInput): WalkLookSite {
  const { document, facts } = input;
  const tall = tallIn(input);
  const sites = steelSiteOf(document, facts, document.steel).roofs;
  return {
    roofs: document.roofs.map((roof, index) => lookOf(roof, sites[index] as SteelRoofSite)),
    rows: rowsLaidOf(document).map(({ row }) => ({ on: row.on, tall: tall(row) })),
  };
}

export function walkSiteOf(input: SiteInput): WalkSite {
  const { document } = input;
  const sites = steelSiteOf(document, input.facts, document.steel).roofs;
  const guards: WalkGuard[] = (document.panels?.safety.lines ?? []).map((line) => ({
    id: line.id,
    on: line.on,
    kind: line.kind === 'lifeline' ? 'lifeline' : 'rail',
    from: line.from,
    to: line.to,
  }));
  return {
    roofs: roofsOf(input, sites),
    rows: rowsOf(input),
    things: thingsOf(document, sites),
    ups: upsOf(input),
    legs: steelLegsOn(document, input.made).map((one) => one.leg),
    guards,
  };
}

/** The roof floor's height at a point: on the roof's sloped face where it lies on one, else its top. */
export function floorUpAt(scene: RoofScene, roof: number, at: GroundPoint): number {
  for (const face of scene.faces) {
    if (face.roof !== roof || !pointInside(at, face.corners)) continue;
    const [a, b, c] = face.corners;
    if (a === undefined || b === undefined || c === undefined) continue;
    // The face is flat in itself: its plane through three corners gives the height anywhere on it.
    const u = { e: b.east - a.east, n: b.north - a.north, z: b.up - a.up };
    const v = { e: c.east - a.east, n: c.north - a.north, z: c.up - a.up };
    const normal = { e: u.n * v.z - u.z * v.n, n: u.z * v.e - u.e * v.z, z: u.e * v.n - u.n * v.e };
    if (Math.abs(normal.z) < 1e-9) continue;
    return a.up - (normal.e * (at.east - a.east) + normal.n * (at.north - a.north)) / normal.z;
  }
  return scene.levels[roof]?.topM ?? 0;
}
