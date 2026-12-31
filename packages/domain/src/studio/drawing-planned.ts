import { documentRead } from './design-drawn';
import { tablesPlaced } from './drawing-placed';
import type { PlanAsk } from './drawing-plan';
import { roofSceneOf } from './roof-scene-build';
import { roofsWorked } from './roof-worked';

/** The design as its papers read it: all of it on one picture, in 3D, with its tables. */
export function planOf({
  document: saved,
  facts,
  latitude,
}: Pick<PlanAsk, 'document' | 'facts'> & { readonly latitude: number }): PlanAsk {
  const document = documentRead(saved, facts);
  const scene = roofSceneOf(document, facts, roofsWorked(document, facts, latitude));
  return { document, facts, scene, tables: tablesPlaced(document, scene) };
}
