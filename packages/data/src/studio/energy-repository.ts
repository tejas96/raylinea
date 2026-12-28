import type { EnergyStartWire } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { bodyAt } from '../errors/errors';

/** The losses of a year that the company gives every new design. */
export interface EnergyRepository {
  start(signal?: AbortSignal): Promise<EnergyStartWire>;
  setStart(body: EnergyStartWire): Promise<void>;
}

export function createEnergyRepository(api: ApiClient): EnergyRepository {
  return {
    start: (signal) => bodyAt(() => api.energyStart.read({ fetchOptions: { signal } }), 200),
    setStart: async (body) => {
      await bodyAt(() => api.energyStart.save({ body }), 204);
    },
  };
}
