import type { MyDay } from '@raylinea/contracts';
import type { ApiClient } from '../client/client';
import { bodyAt } from '../errors/errors';

/** My Day: my open tasks on the active leads I can see, banded and ordered. */
export interface MyDayRepository {
  read(signal?: AbortSignal): Promise<MyDay>;
}

/** The types are INFERRED from the contract, never a hand-written copy of the response. */
export function createMyDayRepository(api: ApiClient): MyDayRepository {
  return {
    read: (signal) => bodyAt(() => api.myDay.read({ fetchOptions: { signal } }), 200),
  };
}
