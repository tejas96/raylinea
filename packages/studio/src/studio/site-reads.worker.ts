/// <reference lib="webworker" />

import type {
  SiteFitReader,
  SiteLineUpReader,
  SitePanelsReader,
  SiteRoofReader,
  SiteScanReader,
  SiteSteelReader,
  SiteStreetReader,
  SiteSunlightReader,
  SiteWalksReader,
  WiringRead,
} from '@raylinea/data/react/studio';
import {
  automaticLineUpOf,
  emptyPlaceOf,
  houseSunOf,
  type OfferWork,
  type PanelCheck,
  type PicturePixels,
  panelLayoutOf,
  panelsCheckedOf,
  panelWaysOf,
  panelWorkOf,
  placedSunsOf,
  roofDataReadsOf,
  roofSunMapsOf,
  roofsSunlightOf,
  type SunBlockers,
  scanFitsOf,
  scanMeshOf,
  siteBlockersOf,
  siteGridsOf,
  steelAnswerOf,
  steelMovedOf,
  streetSunlightOf,
  type WiringGround,
  type WiringWant,
  walkOffersOf,
  wiringAnswerOf,
  wiringGroundOf,
  yearSunSamples,
} from '@raylinea/domain/studio-kernel';
import type { DecodedPiece } from './hooks/use-site-reader';

/**
 * The site's reads off the page's thread (part g): each drawn roof on
 * the height map, so a campus of thirty roofs never stalls a drag; each roof's sunlight, the
 * heaviest maths the studio does; where the scan sees each drawn building; the studio's own
 * line-up of the map; the scan's mesh for LiDAR; the panel maths; the steel and the
 * walkways it offers; and the wiring. Each ask carries its number; its answer the
 * same, with the mesh's and the steel's lists handed over, never copied.
 */
/** A read's ask with its site map named by number: the map came once, in a `site` message. */
type OnSite<T> = Omit<T, 'areas' | 'buildings'> & { readonly site: number };
type SiteInput = Pick<Parameters<SiteRoofReader>[0], 'areas' | 'buildings'> & {
  readonly site: number;
};

/** A panel ask with its design numbered, so one design is made ready once for all its asks. */
type OnDesign<Read extends Exclude<keyof SitePanelsReader, 'check'>> = OnSite<
  Parameters<SitePanelsReader[Read]>[0]
> & {
  readonly numbered: number;
};

type Ask =
  | { readonly id: number; readonly kind: 'site'; readonly input: SiteInput }
  | {
      readonly id: number;
      readonly kind: 'roofs';
      readonly input: OnSite<Parameters<SiteRoofReader>[0]>;
    }
  | {
      readonly id: number;
      readonly kind: 'sunlight';
      readonly input: OnSite<Parameters<SiteSunlightReader>[0]>;
    }
  | {
      readonly id: number;
      readonly kind: 'fits';
      readonly input: OnSite<Parameters<SiteFitReader>[0]>;
    }
  | {
      readonly id: number;
      readonly kind: 'line_up';
      readonly input: Omit<Parameters<SiteLineUpReader>[0], 'pieces'> & {
        readonly pieces: readonly DecodedPiece[];
      };
    }
  | { readonly id: number; readonly kind: 'scan'; readonly input: Parameters<SiteScanReader>[0] }
  | {
      readonly id: number;
      readonly kind: 'street';
      readonly input: OnSite<Parameters<SiteStreetReader>[0]>;
    }
  | { readonly id: number; readonly kind: 'layout'; readonly input: OnDesign<'layout'> }
  | { readonly id: number; readonly kind: 'suns'; readonly input: OnDesign<'suns'> }
  | { readonly id: number; readonly kind: 'house_sun'; readonly input: OnDesign<'houseSun'> }
  | { readonly id: number; readonly kind: 'ways'; readonly input: OnDesign<'ways'> }
  | { readonly id: number; readonly kind: 'why'; readonly input: OnDesign<'why'> }
  | { readonly id: number; readonly kind: 'roof_suns'; readonly input: OnDesign<'roofSuns'> }
  | { readonly id: number; readonly kind: 'check'; readonly input: PanelCheck }
  | { readonly id: number; readonly kind: 'steel'; readonly input: Parameters<SiteSteelReader>[0] }
  | { readonly id: number; readonly kind: 'walks'; readonly input: Parameters<SiteWalksReader>[0] }
  | {
      readonly id: number;
      readonly kind: 'wiring';
      readonly input: OnSite<WiringRead<WiringWant>> & {
        readonly numbered: number;
        readonly want: WiringWant;
      };
    };

/** A `data:` picture as the bytes it holds. */
function blobOf(image: string): Blob {
  const [head = '', body = ''] = image.split(',', 2);
  const type = head.slice('data:'.length).split(';')[0] ?? '';
  const bytes = Uint8Array.from(atob(body), (char) => char.charCodeAt(0));
  return new Blob([bytes], { type });
}

/**
 * A picture piece decoded to its pixels; `null` where it does not decode. A `data:` picture is
 * decoded here; Google's, which the page loaded, come as the page's bitmap.
 */
async function pixelsOf(piece: DecodedPiece): Promise<PicturePixels | null> {
  try {
    const bitmap = piece.bitmap ?? (await createImageBitmap(blobOf(piece.image)));
    const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
    const context = canvas.getContext('2d');
    if (context === null) return null;
    context.drawImage(bitmap, 0, 0);
    const { data } = context.getImageData(0, 0, bitmap.width, bitmap.height);
    const { west, south, east, north } = piece;
    return { rgba: data, width: bitmap.width, height: bitmap.height, west, south, east, north };
  } catch {
    return null;
  }
}

/** The site map this worker holds, its grids decoded once. */
let held: {
  readonly site: number;
  readonly grids: ReturnType<typeof siteGridsOf>;
  readonly buildings: SiteInput['buildings'];
} | null = null;

/** The shade model the street's bands are worked on: built once for each street ask's bands. */
let streetModel: {
  readonly site: number;
  readonly drawn: number;
  readonly blockers: SunBlockers;
} | null = null;

/** The grids of the site an ask names: the one held, or none — an ask answered as failed. */
function gridsOf(site: number) {
  if (held === null || held.site !== site) throw new Error('no site map');
  return held;
}

/** The design the panel maths holds ready, by the site and the number it came with. */
let panelWork: {
  readonly site: number;
  readonly numbered: number;
  readonly work: OfferWork;
} | null = null;

function panelWorkFor({
  site,
  numbered,
  design,
}: Pick<OnDesign<'roofSuns'>, 'site' | 'numbered' | 'design'>) {
  if (panelWork?.site !== site || panelWork.numbered !== numbered) {
    panelWork = { site, numbered, work: panelWorkOf(design, gridsOf(site).grids.areas) };
  }
  return panelWork.work;
}

/** The ground the wiring's maths holds ready, with the panel work it was made from. */
let wiringGround: { readonly work: OfferWork; readonly ground: WiringGround } | null = null;

function wiringGroundFor(work: OfferWork): WiringGround {
  if (wiringGround?.work !== work) wiringGround = { work, ground: wiringGroundOf(work) };
  return wiringGround.ground;
}

async function answerOf(
  ask: Exclude<Ask, { kind: 'site' }>,
): Promise<{ answer: unknown; moved: Transferable[] }> {
  switch (ask.kind) {
    case 'roofs': {
      const { grids } = gridsOf(ask.input.site);
      return { answer: roofDataReadsOf(ask.input.roofs, grids, ask.input.lineUp), moved: [] };
    }
    case 'sunlight': {
      const { roofs, place, year } = ask.input;
      const { grids } = gridsOf(ask.input.site);
      const blockers = siteBlockersOf(grids.areas, ask.input);
      return { answer: roofsSunlightOf(blockers, roofs, place, year), moved: [] };
    }
    case 'fits': {
      const { drawn, lineUp } = ask.input;
      const { grids, buildings } = gridsOf(ask.input.site);
      const outlines = buildings.map((building) => building.outline);
      return { answer: scanFitsOf({ buildings: drawn, outlines, grids, lineUp }), moved: [] };
    }
    case 'line_up': {
      const decoded = await Promise.all(ask.input.pieces.map(pixelsOf));
      const pieces = decoded.flatMap((one) => (one === null ? [] : [one]));
      const { straightDown, scale } = ask.input;
      return { answer: automaticLineUpOf(pieces, straightDown, scale), moved: [] };
    }
    case 'street': {
      const { site, drawn, box, fromRow, rows, place, year, cells } = ask.input;
      if (streetModel?.site !== site || streetModel.drawn !== drawn) {
        const blockers = siteBlockersOf(gridsOf(site).grids.areas, ask.input);
        streetModel = { site, drawn, blockers };
      }
      const band = streetSunlightOf(
        streetModel.blockers,
        box,
        fromRow,
        rows,
        yearSunSamples(place, year),
        cells,
      );
      return { answer: band, moved: [band.shares.buffer] };
    }
    case 'layout':
      return {
        answer: panelLayoutOf(panelWorkFor(ask.input), ask.input.kind, ask.input.roofs),
        moved: [],
      };
    case 'suns': {
      const { rows, kinds, strings } = ask.input;
      return { answer: placedSunsOf(panelWorkFor(ask.input), rows, kinds, strings), moved: [] };
    }
    case 'house_sun':
      return {
        answer: { sun: houseSunOf(ask.input.design, panelWorkFor(ask.input), ask.input) },
        moved: [],
      };
    case 'ways':
      return {
        answer: panelWaysOf(panelWorkFor(ask.input), ask.input.rows, ask.input.kinds),
        moved: [],
      };
    case 'why':
      return { answer: emptyPlaceOf(panelWorkFor(ask.input), ask.input), moved: [] };
    case 'roof_suns': {
      const maps = roofSunMapsOf(panelWorkFor(ask.input));
      return { answer: maps, moved: maps.map(({ shares }) => shares.buffer) };
    }
    case 'check':
      return { answer: panelsCheckedOf(ask.input), moved: [] };
    case 'steel': {
      // Its parts as typed arrays, handed over to the page, never copied.
      const answer = steelAnswerOf(ask.input);
      // A table the maker failed on has no steel and says why; the other tables stand.
      for (const row of answer.made.rows)
        for (const note of row.notes)
          if (note.kind === 'failed')
            console.error(`The steel of row ${row.rows[0] ?? '?'} could not be made: ${note.why}`);
      return { answer, moved: steelMovedOf(answer.made) };
    }
    case 'walks':
      return { answer: walkOffersOf(ask.input), moved: [] };
    case 'wiring': {
      const ground = wiringGroundFor(panelWorkFor(ask.input));
      return { answer: wiringAnswerOf(ground, ask.input.want, ask.input.ask), moved: [] };
    }
    case 'scan': {
      const mesh = scanMeshOf(ask.input);
      return {
        answer: mesh,
        moved: [mesh.positions.buffer, mesh.normals.buffer, mesh.indices.buffer],
      };
    }
  }
}

self.onmessage = (message: MessageEvent<Ask>) => {
  const ask = message.data;
  // A site map comes once per site answer: its grids are decoded here and kept for the asks after.
  if (ask.kind === 'site') {
    const { site, areas, buildings } = ask.input;
    held = { site, grids: siteGridsOf(areas, buildings), buildings };
    return;
  }
  // An ask whose maths throws, or whose answer cannot be posted (a part that cannot be copied or
  // handed over), is answered as failed: its lane gives its failed answer (the steel's own, else the
  // lane's empty one) and never leaves it waiting. The error itself is logged here, where its stack
  // still points at the maths or the post.
  void answerOf(ask)
    .then(({ answer, moved }) => self.postMessage({ id: ask.id, answer }, { transfer: moved }))
    .catch((error: unknown) => {
      console.error(`The ${ask.kind} ask failed`, error);
      self.postMessage({ id: ask.id, failed: true });
    });
};

// An ask that could not be read here has no number to answer by: the page is told, and its lane
// answers every ask out as failed and starts a new worker at the next ask.
self.onmessageerror = (event) => {
  console.error('site reader worker: an ask could not be read', event);
  self.postMessage({ lost: true });
};
