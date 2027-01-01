import {
  type DrawnOnPiece,
  MAKER_FAILED,
  type PanelAsk,
  type SiteReaders,
} from '@raylinea/data/react/studio';
import { imageOf } from '../components/ground-picture-build';
import { deviceHintsNow } from './use-device-hints';

/** A piece of the picture the roofs were drawn on, with its pixels where the page decoded them. */
export type DecodedPiece = DrawnOnPiece & { readonly bitmap?: ImageBitmap };

/**
 * The web's readers of the site (part g), each lane on its own Web
 * Worker, started at its first ask (the steel's, the walkways' and the wiring's, on the step before:
 * `warmSteelReader`, `warmWiringReader`) and kept, each answer matched to its ask by number. Roof reads and the line-up
 * are light and each one answers. Sunlight, the scan's fits and its mesh are heavy,
 * so they never queue: while one is worked out only the newest ask waits, and every ask it passes
 * is answered empty at once (its asker has moved on). The panel maths is asked for several layouts
 * of one design, so there only an ask of an older design is passed. The worker is kept — stopping it on each ask
 * made a fast run of nudges start worker after worker, and one that failed to load read as the
 * scan failing. A worker that breaks answers every ask out as failed — its lane's empty answer, where
 * the lane has no failed one of its own — and the next ask starts a new one; so does an answer or an ask
 * that could not be read on its way, which has no number to be matched by. The site's height map goes
 * to each worker once per site answer.
 */
type Kind =
  | 'roofs'
  | 'sunlight'
  | 'fits'
  | 'line_up'
  | 'scan'
  | 'street'
  | 'layout'
  | 'suns'
  | 'house_sun'
  | 'ways'
  | 'why'
  | 'roof_suns'
  | 'check'
  | 'steel'
  | 'walks'
  | 'wiring';

interface Ask {
  readonly id: number;
  readonly kind: Kind;
  readonly input: unknown;
}

/** What the worker tells: an ask's answer, or that it failed; or that an ask could not be read there. */
type Told =
  | { readonly id: number; readonly answer?: unknown; readonly failed?: true }
  | { readonly lost: true };

/** A site answer's height map: its areas and buildings, the heavy part of a read's ask. */
interface SiteMap {
  readonly areas: object;
  readonly buildings: unknown;
}

/**
 * A site answer's map and a design as the panel maths reads it, numbered once each by the object
 * itself: a lane hands its worker a map once, and each ask after names it by number — the map (up to a
 * few MB) is never copied and decoded again.
 */
const numbers = new WeakMap<object, number>();
let numbered = 0;
function numberOf(one: object): number {
  const known = numbers.get(one);
  if (known !== undefined) return known;
  numbered += 1;
  numbers.set(one, numbered);
  return numbered;
}

function mapOf(input: unknown): SiteMap | null {
  if (typeof input !== 'object' || input === null || !('areas' in input)) return null;
  const { areas, buildings } = input as { areas: unknown; buildings: unknown };
  return typeof areas === 'object' && areas !== null ? { areas, buildings } : null;
}

/** Which asks a lane works out: each one, or — a heavy lane — those no newer ask passes by. */
type Order = 'each' | ((newer: Ask, waits: Ask) => boolean);
const NEWEST: Order = () => true;

/**
 * A heavy lane's other answers: what a failed ask gets (its empty answer where it has none of its
 * own), and the asks that go ahead of the waiting asks that are not.
 */
interface LaneMore {
  readonly failed?: () => unknown;
  readonly ahead?: (ask: Ask) => boolean;
}

function lane(order: Order, empty: () => unknown, more: LaneMore = {}) {
  const failedOf = more.failed ?? empty;
  let worker: Worker | null = null;
  let asked = 0;
  const waiting = new Map<number, (answer: unknown) => void>();
  /** Each ask out by its kind, so a lane that stops names what it failed. */
  const kinds = new Map<number, Kind>();
  /** A heavy lane's ask being worked out, and those that wait behind it, the oldest first. */
  let working: number | null = null;
  let behind: Ask[] = [];
  /** The site map the worker holds, by number; `null` until it is handed one. */
  let held: number | null = null;
  const answer = (id: number, value: unknown) => {
    waiting.get(id)?.(value);
    waiting.delete(id);
    kinds.delete(id);
  };
  /** The worker broke: said once, every ask out answered failed. */
  const stop = (why: string, event?: unknown) => {
    const failed = [...waiting.keys()].map((id) => kinds.get(id));
    console.error('site reader lane stopped: its asks failed', { why, failed, event });
    for (const each of waiting.values()) each(failedOf());
    waiting.clear();
    kinds.clear();
    working = null;
    behind = [];
    worker?.terminate();
    worker = null;
    held = null;
  };
  /** The ask being worked out is answered: the next one waiting behind it goes. */
  const next = (id: number) => {
    if (id !== working) return;
    working = null;
    const queued = behind.shift();
    if (queued !== undefined) post(queued);
  };
  const post = (ask: Ask) => {
    try {
      send(ask);
    } catch (error) {
      // A send that cannot be copied (DataCloneError) fails only its own ask: the worker, the asks out
      // on it and the queue go on.
      console.error('site reader: an ask could not be sent, it fails', { kind: ask.kind, error });
      answer(ask.id, failedOf());
      next(ask.id);
    }
  };
  const send = (ask: Ask) => {
    if (order !== 'each') working = ask.id;
    const to = workerNow();
    const map = mapOf(ask.input);
    if (map === null) {
      to.postMessage(ask);
      return;
    }
    const site = numberOf(map.areas);
    if (held !== site) {
      to.postMessage({ id: 0, kind: 'site', input: { site, ...map } });
      held = site;
    }
    const { areas: _areas, buildings: _buildings, ...rest } = ask.input as SiteMap;
    to.postMessage({ ...ask, input: { ...rest, site } });
  };
  const workerNow = () => {
    if (worker !== null) return worker;
    const started = new Worker(new URL('../site-reads.worker.ts', import.meta.url), {
      type: 'module',
    });
    started.onmessage = (message: MessageEvent<Told>) => {
      const told = message.data;
      if ('lost' in told) {
        stop('lost', told);
        return;
      }
      const { id, answer: value, failed } = told;
      answer(id, failed ? failedOf() : value);
      next(id);
    };
    started.onerror = (event) => stop('error', event);
    started.onmessageerror = (event) => stop('message error', event);
    worker = started;
    return started;
  };
  const ask = <T>(kind: Kind, input: unknown): Promise<T> =>
    new Promise((resolve) => {
      asked += 1;
      const ask: Ask = { id: asked, kind, input };
      waiting.set(ask.id, resolve as (value: unknown) => void);
      kinds.set(ask.id, kind);
      if (order === 'each' || working === null) {
        post(ask);
        return;
      }
      // One is being worked out: this one waits behind it — or ahead of the waiting ones that may
      // not go ahead — and each one it passes is answered.
      const passed = behind.filter((waits) => order(ask, waits));
      const kept = behind.filter((waits) => !passed.includes(waits));
      const at = more.ahead?.(ask) === true ? kept.findIndex((waits) => !more.ahead?.(waits)) : -1;
      behind = at < 0 ? [...kept, ask] : [...kept.slice(0, at), ask, ...kept.slice(at)];
      for (const { id } of passed) answer(id, empty());
    });
  // Its worker started ahead of its first ask: loading the kernel takes a moment the ask never waits for.
  return Object.assign(ask, { warm: () => void workerNow() });
}

/**
 * A panel ask of another design passes by every one that waits; of the same design, the asks of an
 * older wish of its own kind: four layouts of one wish are all worked out.
 */
function panelPassed(newer: Ask, waits: Ask): boolean {
  const now = newer.input as NumberedPanels;
  const then = waits.input as NumberedPanels;
  return now.numbered !== then.numbered || (newer.kind === waits.kind && now.wish !== then.wish);
}

/** A panel ask with its design numbered: the worker makes a design ready once for all its asks. */
type NumberedPanels = PanelAsk & { readonly numbered: number };
const numberedDesign = <Input extends Pick<PanelAsk, 'design'>>(
  input: Input,
): Input & Pick<NumberedPanels, 'numbered'> => ({
  ...input,
  numbered: numberOf(input.design),
});

const roofLane = lane('each', () => ({}));
const sunlightLane = lane(NEWEST, () => ({}));
const fitLane = lane(NEWEST, () => []);
const lineUpLane = lane('each', () => null);
const scanLane = lane(NEWEST, () => null);
const streetLane = lane(NEWEST, () => null);
const panelLane = lane(panelPassed, () => null);
/** The check of the placed panels, in every step: never behind a layout that takes seconds. */
const checkLane = lane(NEWEST, () => null);
/**
 * The steel: a newer ask passes by an older one of its own scope that still waits, and an
 * ask of the rows in sight goes ahead of a waiting ask of every row, so the first answer of a drag
 * never waits for a whole site. A failed ask is answered `MAKER_FAILED`, never the `null` of one passed by.
 */
const inSight = (ask: Ask) => (ask.input as { rows?: readonly string[] }).rows !== undefined;
const steelLane = lane(
  (newer, waits) => inSight(newer) === inSight(waits),
  () => null,
  { failed: () => MAKER_FAILED, ahead: inSight },
);

/**
 * The walkways offered: heavy on a big site, so only the newest ask waits. A failed ask is answered
 * `MAKER_FAILED`, never the `null` of one passed by.
 */
const walksLane = lane(NEWEST, () => null, { failed: () => MAKER_FAILED });

/**
 * A wiring ask passes by every one of another design, and the older ones of its own kind: a card's own ask
 * never takes the place of the one a person pressed for.
 */
type NumberedWiring = Pick<NumberedPanels, 'numbered'> & {
  readonly want: string;
  readonly pressed?: true;
};
const wiringPassed = (newer: Ask, waits: Ask): boolean => {
  const [now, then] = [newer.input as NumberedWiring, waits.input as NumberedWiring];
  const alike = now.want === then.want && now.pressed === then.pressed;
  return now.numbered !== then.numbered || alike;
};
/** The wiring, on a worker of its own: a string changed by hand never waits for the steel. */
const wiringLane = lane(wiringPassed, () => null, { failed: () => MAKER_FAILED });

/**
 * A piece the worker can read: a `data:` picture as sent, else the page decodes it — Google's
 * pictures and tiles, loaded with CORS so their pixels may be read — and hands its pixels over as
 * a bitmap, the same picture with its credit strip in pixels and box alike.
 */
async function decodedOf(piece: DrawnOnPiece): Promise<DecodedPiece> {
  if (piece.image.startsWith('data:')) return piece;
  try {
    return { ...piece, bitmap: await createImageBitmap(await imageOf(piece.image)) };
  } catch {
    return piece;
  }
}

/**
 * The steel's worker and the walkways' started before the Structure step asks them, on the step before
 * (`DesignScreen`): the first walkway offer waits only for its maths.
 */
export const warmSteelReader = (): void => {
  steelLane.warm();
  walksLane.warm();
};

/** The wiring's worker, started on the step before it. */
export const warmWiringReader = (): void => wiringLane.warm();

/** The panel rows in sight, read from the camera as it stands when it is asked; the scene sets it. */
export const rowsInSight: { current: SiteReaders['rowsInSight'] } = { current: undefined };

export const workerSiteReaders: SiteReaders = {
  roofs: (input) => roofLane('roofs', input),
  sunlight: (input) => sunlightLane('sunlight', input),
  fits: (input) => fitLane('fits', input),
  lineUp: async (input) =>
    lineUpLane('line_up', { ...input, pieces: await Promise.all(input.pieces.map(decodedOf)) }),
  scan: (layers) => scanLane('scan', layers),
  street: (input) => streetLane('street', input),
  panels: {
    layout: (input) => panelLane('layout', numberedDesign(input)),
    suns: (input) => panelLane('suns', numberedDesign(input)),
    houseSun: (input) => panelLane('house_sun', numberedDesign(input)),
    ways: (input) => panelLane('ways', numberedDesign(input)),
    why: (input) => panelLane('why', numberedDesign(input)),
    roofSuns: (input) => panelLane('roof_suns', numberedDesign(input)),
    check: (input) => checkLane('check', input),
  },
  steel: (input) => steelLane('steel', input),
  rowsInSight: (most) => rowsInSight.current?.(most) ?? [],
  walks: (input) => walksLane('walks', input),
  wiring: (want, input) => wiringLane('wiring', { ...numberedDesign(input), want }),
  // A small device works Sunlight on the roofs alone (S2.6).
  device: deviceHintsNow(),
};
