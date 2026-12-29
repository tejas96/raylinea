import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { createHeadersSchema, GROWING_BODY } from '../common';
import { baseError, errorEnvelope, keyReusedEnvelope, unauthenticatedEnvelope } from '../error';
import {
  createDesignSchema,
  designActRefusedEnvelope,
  designDetailSchema,
  designHostParamsSchema,
  designParamsSchema,
  designSetSchema,
  recommendDesignSchema,
} from './design';
import {
  designDocumentSchema,
  designSaveConflictEnvelope,
  editTurnSchema,
  saveDocumentSchema,
  savedDocumentSchema,
  skyPictureQuerySchema,
  skyPictureSchema,
} from './document';
import {
  addCadPlanSchema,
  addDesignPictureSchema,
  designPictureFileRefusedEnvelope,
  designPictureParamsSchema,
  designPictureSchema,
} from './picture';
import {
  placeAnswerSchema,
  placeAtQuerySchema,
  placeDetailsQuerySchema,
  placeSuggestionsQuerySchema,
  placeSuggestionsSchema,
} from './places';
import { saveSiteSchema } from './site';
import { siteDataSchema } from './site-data';
import { skyGroundSchema } from './sky-ground';
import { steelCostQuerySchema, steelCostSchema } from './steel-cost';
import { sunYieldSchema } from './sun-yield';
import { siteWeatherSchema } from './weather';

const c = initContract();

/*
 * The design studio as Raylinea hosts it: a design hangs on a lead, is read by whoever may read
 * that lead and by who prices or buys for it, and is made and changed by whoever holds
 * `studio.create_edit_designs` and reaches the lead. This file is the one place the studio's wire spells the host's record; every shape it carries is the studio's
 * own.
 */

const notFound = errorEnvelope(baseError('NOT_FOUND'));

export const studioContract = c.router({
  leadDesigns: {
    method: 'GET',
    path: '/leads/:id/designs',
    pathParams: designHostParamsSchema,
    summary: 'The designs of one lead, newest first, and whether the reader may add one',
    responses: { 200: designSetSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  create: {
    method: 'POST',
    path: '/leads/:id/designs',
    pathParams: designHostParamsSchema,
    headers: createHeadersSchema,
    body: createDesignSchema,
    summary:
      'Make the next design of the lead — empty, or a copy of one of its designs; a closed lead takes none',
    responses: {
      201: designDetailSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      422: z.union([designActRefusedEnvelope, keyReusedEnvelope]),
    },
  },
  detail: {
    method: 'GET',
    path: '/designs/:id',
    pathParams: designParamsSchema,
    summary: 'One design: where it stands, the site it is for, and what the reader may do',
    responses: { 200: designDetailSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  saveSite: {
    method: 'PUT',
    path: '/designs/:id/site',
    pathParams: designParamsSchema,
    body: saveSiteSchema,
    summary:
      'Save the site details whole: the site’s facts on the record that holds them, roof or ground on the design',
    responses: {
      200: designDetailSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      422: designActRefusedEnvelope,
    },
  },
  recommend: {
    method: 'PUT',
    path: '/designs/:id/recommended',
    pathParams: designParamsSchema,
    body: recommendDesignSchema,
    summary:
      'Mark the design as the one recommended, or take the mark off — one design of a lead at most',
    responses: { 200: designSetSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  document: {
    method: 'GET',
    path: '/designs/:id/document',
    pathParams: designParamsSchema,
    summary: 'The design document as it stands, who saved it last, and who holds its turn to edit',
    metadata: GROWING_BODY,
    responses: { 200: designDocumentSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  saveDocument: {
    method: 'PUT',
    path: '/designs/:id/document',
    pathParams: designParamsSchema,
    body: saveDocumentSchema,
    summary:
      'Save the whole document over the version it was changed from — refused when someone saved since or holds the turn',
    metadata: GROWING_BODY,
    responses: {
      200: savedDocumentSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      409: designSaveConflictEnvelope,
      422: designActRefusedEnvelope,
    },
  },
  takeEditTurn: {
    method: 'PUT',
    path: '/designs/:id/edit-turn',
    pathParams: designParamsSchema,
    body: c.noBody(),
    summary:
      'Take the turn to edit, or renew it — answered with whoever holds it, the reader only when it was free; a closed lead gives none',
    responses: {
      200: editTurnSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      422: designActRefusedEnvelope,
    },
  },
  giveEditTurn: {
    method: 'DELETE',
    path: '/designs/:id/edit-turn',
    pathParams: designParamsSchema,
    body: c.noBody(),
    summary: 'Give back the turn to edit; a turn the reader does not hold stays as it is',
    responses: { 204: c.noBody(), 401: unauthenticatedEnvelope, 404: notFound },
  },
  addPicture: {
    method: 'POST',
    path: '/designs/:id/pictures',
    pathParams: designParamsSchema,
    headers: createHeadersSchema,
    body: addDesignPictureSchema,
    summary:
      'Keep a picture of the company’s own with the design, read on the device: its facts and its stored parts',
    responses: {
      201: designPictureSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      422: z.union([designPictureFileRefusedEnvelope, designActRefusedEnvelope, keyReusedEnvelope]),
    },
  },
  addCadPlan: {
    method: 'POST',
    path: '/designs/:id/cad-plans',
    pathParams: designParamsSchema,
    headers: createHeadersSchema,
    body: addCadPlanSchema,
    summary:
      'Keep a CAD plan with the design — a stored DWG or binary DXF — and start our server reading it into lines',
    responses: {
      201: designPictureSchema,
      401: unauthenticatedEnvelope,
      404: notFound,
      422: z.union([designPictureFileRefusedEnvelope, designActRefusedEnvelope, keyReusedEnvelope]),
    },
  },
  picture: {
    method: 'GET',
    path: '/designs/:id/pictures/:pictureId',
    pathParams: designPictureParamsSchema,
    summary: 'A picture of the design’s own as it stands, with short-lived links to its parts',
    responses: { 200: designPictureSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  skyPicture: {
    method: 'GET',
    path: '/designs/:id/sky-picture',
    pathParams: designParamsSchema,
    query: skyPictureQuerySchema,
    summary:
      'The sky picture of the design’s site, fetched now and never stored — or why there is none; `view=straight_down` asks for Google’s straight-down picture, from the site’s height data that is kept for 30 days',
    responses: { 200: skyPictureSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  skyGround: {
    method: 'GET',
    path: '/designs/:id/sky-ground',
    pathParams: designParamsSchema,
    summary:
      'The site’s ground plan: signed addresses of Google’s wide pictures and its tiles, which the browser loads from Google itself — or why there is none',
    responses: { 200: skyGroundSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  siteData: {
    method: 'GET',
    path: '/designs/:id/site-data',
    pathParams: designParamsSchema,
    summary:
      'What the height map, the building data, the far hills and the time zone say of the design’s site — and what did not answer',
    metadata: GROWING_BODY,
    responses: { 200: siteDataSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  sunYield: {
    method: 'GET',
    path: '/designs/:id/sun-yield',
    pathParams: designParamsSchema,
    summary:
      'What 1 kWp makes in a year at the design’s site, and how that changes with the tilt and the direction of the panels — and whether more of it is still being asked',
    responses: { 200: sunYieldSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  weather: {
    method: 'GET',
    path: '/designs/:id/weather',
    pathParams: designParamsSchema,
    summary:
      'The weather at the design’s site, one fact at a time with its source and its day — and whether outside sources are still being asked',
    responses: { 200: siteWeatherSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
  steelCost: {
    method: 'GET',
    path: '/designs/:id/steel-cost',
    pathParams: designParamsSchema,
    query: steelCostQuerySchema,
    summary:
      'What weights of the design’s steel cost at the company’s price for a kg of steel — or that it has none',
    responses: { 200: steelCostSchema, 401: unauthenticatedEnvelope, 404: notFound },
  },
});

/** Finding a site's place. No company record is read: the routes ask the map service alone. */
export const placesContract = c.router({
  suggest: {
    method: 'GET',
    path: '/places/suggestions',
    query: placeSuggestionsQuerySchema,
    summary: 'Places that match a typed address, in the company’s market',
    responses: { 200: placeSuggestionsSchema, 401: unauthenticatedEnvelope },
  },
  details: {
    method: 'GET',
    path: '/places/details',
    query: placeDetailsQuerySchema,
    summary: 'The address, the point and the region of a suggested place',
    responses: { 200: placeAnswerSchema, 401: unauthenticatedEnvelope },
  },
  at: {
    method: 'GET',
    path: '/places/at',
    query: placeAtQuerySchema,
    summary: 'The address and the region at a typed point',
    responses: { 200: placeAnswerSchema, 401: unauthenticatedEnvelope },
  },
});
