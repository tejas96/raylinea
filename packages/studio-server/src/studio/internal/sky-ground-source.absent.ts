import type { SkyGround } from '@raylinea/contracts';
import type { SkyGroundSource } from './sky-ground-source';

/** Where no provider is set up: the studio falls back to the sky picture route. */
export class AbsentSkyGroundSource implements SkyGroundSource {
  readonly setUp = false;

  async groundAt(): Promise<SkyGround | null> {
    return null;
  }
}
