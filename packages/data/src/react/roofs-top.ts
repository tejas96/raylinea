import { type RoofScene, tallestTopM } from '@raylinea/domain';

/** How high the tallest roof's top stands, for the camera and the model; 0 before a roof. */
export const roofsTopM = (scene: Pick<RoofScene, 'levels'>): number => tallestTopM(scene);
