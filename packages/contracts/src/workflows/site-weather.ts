import { z } from 'zod';
import { defineWorkflow } from './registry';

/*
 * The studio's own weather tables, loaded on our server (`T-M05-005`): the cyclone tracks of IBTrACS
 * and the coastline of OpenStreetMap. Each place question is then a look-up in our own database, and
 * nothing of a site leaves us for it. Their steps run in the api, beside the tables; the worker holds
 * the sequences. The api starts a load when a view finds its table not loaded: the coast empty, or
 * the storms without their history since 1980.
 */

/**
 * The IBTrACS files the storm table is read from: every basin's tracks since 1980, the years a
 * view shows, and the last three years, which IBTrACS rewrites each week as its agencies settle them.
 */
export const STORM_FILES = ['since1980', 'last3years'] as const;
export type StormFile = (typeof STORM_FILES)[number];

const loaded = z.object({ rows: z.number().int().nonnegative() });

/** The storms' whole history, started by the api while the table does not hold it. */
export const stormsLoadedWorkflow = defineWorkflow({
  name: 'stormsLoaded',
  taskQueue: 'raylinea-studio',
  input: z.object({}),
  result: loaded,
  signals: {},
  queries: {},
  workflowId: () => 'storms-loaded',
  // A load that failed is started again by a later view that finds the history missing.
  startsAgainAfterFailure: true,
});

/**
 * The weekly refresh: a cyclone IBTrACS adds shows within a week. It refuses, for good, until the
 * history is loaded, so the table never holds three years alone.
 */
export const stormsRefreshedWorkflow = defineWorkflow({
  name: 'stormsRefreshed',
  taskQueue: 'raylinea-studio',
  input: z.object({}),
  result: loaded,
  signals: {},
  queries: {},
  workflowId: () => 'storms-refreshed',
});

/** The schedule's permanent id: one per cluster, created by the api when it is absent. */
export const STORMS_REFRESHED_SCHEDULE_ID = 'storms-refreshed';

/** The load of the coastline at its two levels, started by the api while the table is empty. */
export const coastlineLoadedWorkflow = defineWorkflow({
  name: 'coastlineLoaded',
  taskQueue: 'raylinea-studio',
  input: z.object({}),
  result: loaded,
  signals: {},
  queries: {},
  workflowId: () => 'coastline-loaded',
  startsAgainAfterFailure: true,
});

/**
 * The api's steps, by NAME on both sides. Each is safe to run again, and each writes in one
 * transaction that also keeps the day of the load: `loadStorms` puts each storm the file holds in
 * afresh, its old points gone; `loadCoastline` puts the whole coast in afresh. A load that would
 * write nothing fails, and the table stays as it was.
 */
export interface SiteWeatherLoadActivities {
  loadStorms(input: { readonly file: StormFile }): Promise<z.infer<typeof loaded>>;
  loadCoastline(): Promise<z.infer<typeof loaded>>;
}
