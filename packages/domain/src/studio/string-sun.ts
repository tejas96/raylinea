import { type PanelAt, panelKey } from './wiring-runs';

/**
 * What a string loses because its panels do not get the same light. One current goes through all of them, so
 * at each hour the string takes the current that gives the most: the panels that get less light are passed
 * by, or hold the others back to their own.
 */

/** One panel's light at each sample of the year. Its sum is what the panel would make on its own. */
export type PanelLight = Float32Array;

/** The most that panels of so much light each give on one current. Sorts the list it is given. */
function onOneCurrent(lights: Float32Array): number {
  lights.sort();
  let most = 0;
  for (let i = 0; i < lights.length; i += 1)
    most = Math.max(most, (lights[i] as number) * (lights.length - i));
  return most;
}

/** What one string loses in the year, in the measure of its panels' light. */
function lostIn(lights: readonly PanelLight[]): number {
  const samples = lights[0]?.length ?? 0;
  const now = new Float32Array(lights.length);
  let lost = 0;
  for (let at = 0; at < samples; at += 1) {
    let all = 0;
    lights.forEach((light, i) => {
      const own = light[at] as number;
      now[i] = own;
      all += own;
    });
    lost += all - onOneCurrent(now);
  }
  return Math.max(0, lost);
}

/** What each string loses, shared alike over its panels: by `panelKey`. */
export function heldInStrings(
  strings: readonly (readonly PanelAt[])[],
  lightOf: (panel: PanelAt) => PanelLight | undefined,
): ReadonlyMap<string, number> {
  const held = new Map<string, number>();
  for (const string of strings) {
    const lit = string.flatMap((panel) => {
      const light = lightOf(panel);
      return light === undefined ? [] : [{ panel, light }];
    });
    const each = lostIn(lit.map(({ light }) => light)) / Math.max(1, lit.length);
    for (const { panel } of lit) held.set(panelKey(panel), each);
  }
  return held;
}
