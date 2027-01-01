import type { LookFamily } from '@raylinea/domain';
import { RepeatWrapping, SRGBColorSpace, type Texture, TextureLoader } from 'three';

/** Sharp at a glancing look, as a sheet's ribs are seen down a long roof. */
const MAX_ANISOTROPY = 8;

export interface LookMaps {
  readonly albedo: Texture;
  readonly normal: Texture;
  readonly rough: Texture;
}

/** Each look's maps, loaded once for the page: the same three for every roof that wears it. */
const LOADED = new Map<LookFamily, Promise<LookMaps>>();
const loader = new TextureLoader();

export function lookMapsOf(family: LookFamily): Promise<LookMaps> {
  const known = LOADED.get(family);
  if (known !== undefined) return known;
  const load = async (kind: 'albedo' | 'normal' | 'rough') => {
    const texture = await loader.loadAsync(`/studio/looks/${family}_${kind}.webp`);
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.anisotropy = MAX_ANISOTROPY;
    if (kind === 'albedo') texture.colorSpace = SRGBColorSpace;
    return texture;
  };
  const maps = Promise.all([load('albedo'), load('normal'), load('rough')]).then(
    ([albedo, normal, rough]) => ({ albedo, normal, rough }),
  );
  // A look that failed to load is tried again the next time it is drawn.
  maps.catch(() => LOADED.delete(family));
  LOADED.set(family, maps);
  return maps;
}
