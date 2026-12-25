import { panelKw } from '../scene/design';
import { clamp, mix, read, smooth } from '../scene/maths';
import { cellsPerPanel, panels } from './roof';
import type { HouseData } from './scene-data';

/** What is left after the losses in cables, heat and the inverter. */
const systemShare = 0.86;
/** Light from the open sky, as a part of the straight sunlight. It also reaches a shaded cell. */
const skyShare = 0.1;

/** Straight sunlight in kW for each square metre, less when the sun is low and the air is thick. */
function sunlight(height: number) {
  if (height <= 0) return 0;
  const air = 1 / Math.max(0.03, Math.sin((height * Math.PI) / 180));
  return 1.353 * 0.7 ** (air ** 0.678);
}

/** Two neighbours in a list of moments, and how far the time is between them. */
export function between(value: number, last: number) {
  const place = clamp(value, 0, last);
  const before = Math.floor(place);
  return { before, after: Math.min(last, before + 1), part: place - before };
}

export function createPower(data: HouseData) {
  const cellCount = panels.length * cellsPerPanel;
  const lastMoment = data.sun.length - 1;
  // Energy of every cell since the morning, after each half hour.
  const collected = [new Float32Array(cellCount)];
  const moments = data.sun.map(({ height, facing, lit }) => {
    const beam = sunlight(height);
    const sum = new Float32Array(read(collected, collected.length - 1));
    const byPanel = new Float32Array(panels.length);
    for (let cell = 0; cell < cellCount; cell++) {
      const light = beam * ((lit[cell] === '1' ? facing : 0) + skyShare);
      const panel = Math.floor(cell / cellsPerPanel);
      sum[cell] = read(sum, cell) + light / 2;
      byPanel[panel] = read(byPanel, panel) + light / cellsPerPanel;
    }
    collected.push(sum);
    return { byPanel, open: beam * (facing + skyShare) };
  });

  const wholeDay = read(collected, collected.length - 1);
  const least = Math.min(...wholeDay);
  const most = Math.max(...wholeDay);
  const spread = most - least || 1;

  const byEnergy = panels
    .map(({ index }) => {
      const from = index * cellsPerPanel;
      const energy = wholeDay
        .slice(from, from + cellsPerPanel)
        .reduce((sum, cell) => sum + cell, 0);
      return { index, energy };
    })
    .sort((a, b) => b.energy - a.energy);
  const order = new Float32Array(panels.length);
  byEnergy.forEach(({ index }, place) => {
    order[index] = place / (panels.length - 1);
  });

  function moment(hour: number) {
    const { before, after, part } = between((hour - 6) * 2, lastMoment);
    return { from: read(moments, before), to: read(moments, after), part };
  }

  return {
    /** 0 for the panel with the most sun, which lands first, to 1 for the last one. */
    order,
    /** kW of every panel at this hour. */
    at(hour: number) {
      const { from, to, part } = moment(hour);
      return panels.map(
        ({ index }) =>
          mix(read(from.byPanel, index), read(to.byPanel, index), part) * panelKw * systemShare,
      );
    },
    /** kW of the whole roof at this hour with no shade on it. */
    withoutShade(hour: number) {
      const { from, to, part } = moment(hour);
      return mix(from.open, to.open, part) * panelKw * systemShare * panels.length;
    },
    /** How much sun each cell has had, 0 to 1. `halfHours` counts from 5:30. */
    collected(halfHours: number) {
      const { before, after, part } = between(halfHours, collected.length - 1);
      const from = read(collected, before);
      const to = read(collected, after);
      return (cell: number) => {
        const got = mix(read(from, cell), read(to, cell), part) / most;
        return got * (0.45 + 0.55 * ((read(wholeDay, cell) - least) / spread));
      };
    },
    wholeDay: collected.length - 1,
  };
}
export type Power = ReturnType<typeof createPower>;

/** The shade of the tree and the chimney, measured every 5 minutes from 7:00 to 10:00. */
export function createShade({ shade }: HouseData) {
  function moment(hour: number) {
    return between((hour - shade.start) / shade.step, shade.count - 1);
  }
  return {
    moment,
    strength: (hour: number, evening = 9.7) =>
      smooth(10.2, evening, hour) * smooth(6.6, 7.05, hour),
    /** Part of every panel in the shade. */
    onPanels(hour: number) {
      const { before, after, part } = moment(hour);
      const from = read(shade.power, before);
      const to = read(shade.power, after);
      const strength = smooth(10.2, 9.9, hour) * smooth(6.6, 7.05, hour);
      return panels.map(({ index }) => mix(read(from, index), read(to, index), part) * strength);
    },
  };
}
export type Shade = ReturnType<typeof createShade>;
