import { initContract } from '@ts-rest/core';
import { z } from 'zod';
import { unauthenticatedEnvelope } from '../error';
import { lossesSchema } from './energy-hand';

const c = initContract();

/**
 * The losses of a year that a company gives every new design, each in percent by its name; one that is not
 * here starts as the market says. `{}`: none.
 */
export const energyStartSchema = z.object({ losses: lossesSchema });
export type EnergyStartWire = z.infer<typeof energyStartSchema>;

export const energyStartContract = c.router({
  read: {
    method: 'GET',
    path: '/energy/start',
    summary: 'The losses of a year that every new design of the company starts with',
    responses: { 200: energyStartSchema, 401: unauthenticatedEnvelope },
  },
  save: {
    method: 'PUT',
    path: '/energy/start',
    body: energyStartSchema,
    summary: 'Give every new design these losses, or none',
    responses: { 204: c.noBody(), 401: unauthenticatedEnvelope },
  },
});
