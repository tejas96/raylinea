/**
 * The way of one job, from the first call to the service after years: every record of a customer stands
 * at one of these parts. Its word is `way.<part>`.
 */
export const WAY_PARTS = ['lead', 'quote', 'proposal', 'project', 'powerOn', 'service'] as const;
export type WayPart = (typeof WAY_PARTS)[number];

/**
 * The plant on that way: not there yet, ready and waiting for the meter, making power, or standing still.
 */
export const PLANT_STATES = ['ahead', 'waiting', 'running', 'stopped'] as const;
export type PlantState = (typeof PLANT_STATES)[number];
