import type {
  AddCadPlan,
  AddDesignPicture,
  AddSteelFrame,
  CreateDesign,
  DesignDetail,
  DesignDocumentWire,
  DesignPictureWire,
  DesignSet,
  EditTurnWire,
  GeoPoint,
  MemberRef,
  PlaceAnswer,
  PlaceSuggestions,
  SaveDocument,
  SavedDocument,
  SaveSite,
  SaveSteelFrame,
  SiteDataWire,
  SiteWeatherWire,
  SkyGroundWire,
  SkyPictureQuery,
  SkyPictureWire,
  SteelCostWire,
  SteelFrameRow,
  SunYieldWire,
} from '@raylinea/contracts';
import { IF_MATCH_HEADER } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { createCreationKeys } from '../client/creation-key';
import { ApiError, bodyAt, bodyOrRefusalAt, bodyOrRefusalsAt } from '../errors/errors';

/** An act the studio refuses, with domain's reason — a closed lead takes no design and no site change. */
export class DesignActRefusedError extends ApiError {
  constructor(
    /** Domain's `DesignActRefusal` — or one a newer server has learned. */
    readonly refusal: string,
    message: string,
    code: string,
  ) {
    super(422, message, { code });
    this.name = 'DesignActRefusedError';
  }
}

/**
 * A save the studio refuses in place: someone saved after the version it was made on — who, and
 * when — or another person holds the design's turn to edit. Nothing merges.
 */
export class DocumentConflictError extends ApiError {
  constructor(
    readonly conflict:
      | {
          readonly kind: 'saved-first';
          readonly version: number;
          readonly savedAt: string;
          readonly savedBy: MemberRef | null;
          /** The save that came first was this opening's own, whose answer was lost. */
          readonly byThisOpening: boolean;
        }
      | { readonly kind: 'turn-held'; readonly editor: MemberRef },
    message: string,
    code: string,
  ) {
    super(409, message, { code });
    this.name = 'DocumentConflictError';
  }
}

/** A 422 that carries domain's reason leaves as `DesignActRefusedError`; any other as its code. */
function actRefusal(error: {
  code: string;
  message: string;
  facts?: { refusal?: string } | undefined;
}): ApiError {
  const refusal = error.facts?.refusal;
  return refusal === undefined
    ? new ApiError(422, error.message, { code: error.code })
    : new DesignActRefusedError(refusal, error.message, error.code);
}

/**
 * Designs: the reads within the reader's lead scope — a design outside it answers
 * 404 — and every act. A refusal a screen answers in place leaves as `DesignActRefusedError`.
 */
export interface StudioRepository {
  /** A lead's designs, newest change first, and whether the reader may add one. */
  designsOf(leadId: string, signal?: AbortSignal): Promise<DesignSet>;
  design(id: string, signal?: AbortSignal): Promise<DesignDetail>;
  /**
   * The lead's next design. The same body sent again — a second tap after a dropped answer —
   * carries the same retry key and answers the design the first send made.
   */
  create(leadId: string, body: CreateDesign): Promise<DesignDetail>;
  /** Site details saved whole; answers the design as it now stands. */
  saveSite(id: string, body: SaveSite): Promise<DesignDetail>;
  /** The recommended mark set or taken off; answers the lead's designs as they now stand. */
  recommend(id: string, recommended: boolean): Promise<DesignSet>;
  /** The design document as it stands, who saved it last, and whose turn it is. */
  document(id: string, signal?: AbortSignal): Promise<DesignDocumentWire>;
  /**
   * The whole document saved over the version it was changed from. A refusal the studio answers
   * in place leaves as `DocumentConflictError`, a closed lead's as `DesignActRefusedError`.
   */
  saveDocument(id: string, body: SaveDocument): Promise<SavedDocument>;
  /**
   * The turn to edit taken or renewed, answered with whoever holds it after. A closed lead's design
   * gives none, and leaves as `DesignActRefusedError`.
   */
  takeEditTurn(id: string): Promise<EditTurnWire>;
  /** The turn to edit given back. */
  giveEditTurn(id: string): Promise<void>;
  /**
   * The site's ground plan: addresses of Google's pictures and tiles, which the
   * browser loads from Google itself, or why there is none. An api older than it answers 404, read
   * as a failure: the studio falls back to the sky picture.
   */
  skyGround(id: string, signal?: AbortSignal): Promise<SkyGroundWire>;
  /** The sky picture of the design's site, fetched now, or why there is none. */
  skyPicture(
    id: string,
    signal?: AbortSignal,
    view?: SkyPictureQuery['view'],
  ): Promise<SkyPictureWire>;
  /**
   * What the height map, the building data, the far hills and the time zone say of the design's
   * site, and what did not answer.
   */
  siteData(id: string, signal?: AbortSignal): Promise<SiteDataWire>;
  /**
   * What 1 kWp makes in a year at the design's site, and how its tilt and direction change that;
   * `asking` while the energy source still answers for the place.
   */
  sunYield(id: string, signal?: AbortSignal): Promise<SunYieldWire>;
  /**
   * The weather at the design's site, each fact with its source and its day; `asking`
   * while outside sources still answer for the place.
   */
  weather(id: string, signal?: AbortSignal): Promise<SiteWeatherWire>;
  /**
   * What weights of the design's steel cost at the company's price for a kg of steel,
   * worked out on the server; `ratePerKg: null` where the company has none. Asked only by a reader
   * with the catalog's price right: anyone else is refused.
   */
  steelCost(id: string, kilos: readonly number[], signal?: AbortSignal): Promise<SteelCostWire>;
  /**
   * The company's own steel frames that are not archived: among them the cable frames and
   * in-roof kits a person typed from a maker's sheet, which the Structure step offers. One page of
   * them, with how many there are: the reader reads every page.
   */
  steelFrames(page: number, signal?: AbortSignal): Promise<FramesPage>;
  /** A frame kept for the company's designs to take (a maker's table); a retry carries one key. */
  addSteelFrame(body: AddSteelFrame): Promise<SteelFrameRow>;
  /**
   * A change of a company's frame made on its `version`: its name, its limits or who signed it.
   * Refused with 409 when it changed since, and with 422 `STEEL_FRAME_SIGNED` when a signed frame's
   * limits would change with no new signature.
   */
  saveSteelFrame(id: string, version: number, body: SaveSteelFrame): Promise<SteelFrameRow>;
  /** A company's frame archived: designs that took it keep their own copy. */
  archiveSteelFrame(id: string): Promise<void>;
  /**
   * A picture of the company's own read on the device, kept with the design; the
   * same send again carries the same retry key. A refusal leaves as an `ApiError` naming its code.
   */
  addPicture(id: string, body: AddDesignPicture): Promise<DesignPictureWire>;
  /** A CAD plan kept, and our server's read of it started; it answers the picture `reading`. */
  addCadPlan(id: string, body: AddCadPlan): Promise<DesignPictureWire>;
  /** A picture of the design's own as it stands, with short-lived links to its parts. */
  picture(id: string, pictureId: string, signal?: AbortSignal): Promise<DesignPictureWire>;
}

/** The company's frames read in one page: the most a page holds. */
const STEEL_FRAMES_PAGE = 100;
/** One page of the company's frames, and how many there are in all. */
type FramesPage = { readonly items: readonly SteelFrameRow[]; readonly totalCount: number };

/** The types are INFERRED from the contract, never a hand-written copy of the response. */
export function createStudioRepository(api: ApiClient): StudioRepository {
  const routes = api.studio;
  const createKeys = createCreationKeys();
  const pictureKeys = createCreationKeys();
  const frameKeys = createCreationKeys();
  const at = (id: string) => ({ params: { id } });
  return {
    designsOf: (leadId, signal) =>
      bodyAt(() => routes.leadDesigns({ ...at(leadId), fetchOptions: { signal } }), 200),
    design: (id, signal) =>
      bodyAt(() => routes.detail({ ...at(id), fetchOptions: { signal } }), 200),
    create: async (leadId, body) => {
      const answer = await bodyOrRefusalAt(
        () =>
          routes.create({
            ...at(leadId),
            body,
            headers: createKeys.headersFor({ leadId, ...body }),
          }),
        201,
        422,
      );
      if (!answer.answered) throw actRefusal(answer.refusal.error);
      createKeys.settle();
      return answer.body;
    },
    saveSite: async (id, body) => {
      const answer = await bodyOrRefusalAt(() => routes.saveSite({ ...at(id), body }), 200, 422);
      if (!answer.answered) throw actRefusal(answer.refusal.error);
      return answer.body;
    },
    recommend: (id, recommended) =>
      bodyAt(() => routes.recommend({ ...at(id), body: { recommended } }), 200),
    document: (id, signal) =>
      bodyAt(() => routes.document({ ...at(id), fetchOptions: { signal } }), 200),
    saveDocument: async (id, body) => {
      const answer = await bodyOrRefusalsAt(
        () => routes.saveDocument({ ...at(id), body }),
        200,
        [409, 422],
      );
      if (answer.answered) return answer.body;
      const { refused } = answer;
      if (refused.status === 422) throw actRefusal(refused.body.error);
      const { error } = refused.body;
      throw new DocumentConflictError(
        error.code === 'DESIGN_SAVED_FIRST'
          ? { kind: 'saved-first', ...error.facts }
          : { kind: 'turn-held', editor: error.facts.editor },
        error.message,
        error.code,
      );
    },
    takeEditTurn: async (id) => {
      const answer = await bodyOrRefusalAt(() => routes.takeEditTurn(at(id)), 200, 422);
      if (!answer.answered) throw actRefusal(answer.refusal.error);
      return answer.body;
    },
    giveEditTurn: async (id) => {
      await bodyAt(() => routes.giveEditTurn(at(id)), 204);
    },
    skyPicture: (id, signal, view) =>
      bodyAt(
        () =>
          routes.skyPicture({
            ...at(id),
            query: view === undefined ? {} : { view },
            fetchOptions: { signal },
          }),
        200,
      ),
    skyGround: (id, signal) =>
      bodyAt(() => routes.skyGround({ ...at(id), fetchOptions: { signal } }), 200),
    siteData: (id, signal) =>
      bodyAt(() => routes.siteData({ ...at(id), fetchOptions: { signal } }), 200),
    sunYield: (id, signal) =>
      bodyAt(() => routes.sunYield({ ...at(id), fetchOptions: { signal } }), 200),
    weather: (id, signal) =>
      bodyAt(() => routes.weather({ ...at(id), fetchOptions: { signal } }), 200),
    steelCost: (id, kilos, signal) =>
      bodyAt(
        () =>
          routes.steelCost({
            ...at(id),
            // Three decimals at most: the route takes a kilo to the gram.
            query: { kg: kilos.map((kg) => Number(kg.toFixed(3))).join(',') },
            fetchOptions: { signal },
          }),
        200,
      ),
    steelFrames: (page, signal) =>
      bodyAt(
        () =>
          api.steelFrames.list({
            query: { limit: STEEL_FRAMES_PAGE, page },
            fetchOptions: { signal },
          }),
        200,
      ),
    addSteelFrame: async (body) => {
      const row = await bodyAt(
        () => api.steelFrames.add({ body, headers: frameKeys.headersFor(body) }),
        201,
      );
      frameKeys.settle();
      return row;
    },
    saveSteelFrame: (id, version, body) =>
      bodyAt(
        () =>
          api.steelFrames.save({
            ...at(id),
            body,
            headers: { [IF_MATCH_HEADER]: String(version) },
          }),
        200,
      ),
    archiveSteelFrame: async (id) => {
      await bodyAt(() => api.steelFrames.archive(at(id)), 204);
    },
    addPicture: async (id, body) => {
      const answer = await bodyOrRefusalAt(
        () =>
          routes.addPicture({ ...at(id), body, headers: pictureKeys.headersFor({ id, ...body }) }),
        201,
        422,
      );
      if (!answer.answered) throw actRefusal(answer.refusal.error);
      pictureKeys.settle();
      return answer.body;
    },
    addCadPlan: async (id, body) => {
      const answer = await bodyOrRefusalAt(
        () =>
          routes.addCadPlan({ ...at(id), body, headers: pictureKeys.headersFor({ id, ...body }) }),
        201,
        422,
      );
      if (!answer.answered) throw actRefusal(answer.refusal.error);
      pictureKeys.settle();
      return answer.body;
    },
    picture: (id, pictureId, signal) =>
      bodyAt(() => routes.picture({ params: { id, pictureId }, fetchOptions: { signal } }), 200),
  };
}

/**
 * The place search of Site details. Every answer says whether the map service answered: a search
 * that is down is a state the form draws, never a failed read.
 */
export interface PlacesRepository {
  /** `session` is one search, from its first letter to the picked suggestion. */
  suggest(query: string, session: string, signal?: AbortSignal): Promise<PlaceSuggestions>;
  details(placeId: string, session: string, signal?: AbortSignal): Promise<PlaceAnswer>;
  at(point: GeoPoint, signal?: AbortSignal): Promise<PlaceAnswer>;
}

export function createPlacesRepository(api: ApiClient): PlacesRepository {
  const routes = api.places;
  return {
    suggest: (query, session, signal) =>
      bodyAt(() => routes.suggest({ query: { query, session }, fetchOptions: { signal } }), 200),
    details: (placeId, session, signal) =>
      bodyAt(() => routes.details({ query: { placeId, session }, fetchOptions: { signal } }), 200),
    at: (point, signal) => bodyAt(() => routes.at({ query: point, fetchOptions: { signal } }), 200),
  };
}
