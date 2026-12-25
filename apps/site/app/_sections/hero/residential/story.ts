import { clamp, mix, smooth } from '../scene/maths';
import type { RoofLayers } from './roof-drawing';

export const dayStart = 5.75;
export const dayLength = 12.5;
export const noon = 12;

export const steps = ['scan', 'sun', 'panels', 'wiring'] as const;
export type Step = (typeof steps)[number];

/** opening: the sun becomes the logo. film: one day plays. free: the visitor has the sun. */
const modes = ['opening', 'film', 'free'] as const;
export type Mode = (typeof modes)[number];

export const titles = ['start', 'shade', 'proposal'] as const;
export type Title = (typeof titles)[number];

// The film slows down while the shade is on the roof. One entry for each 0.05 seconds.
const slowedTime = [0];
for (let index = 0, sum = 0; index < 400; index++) {
  const moment = index * 0.05 + 0.025;
  sum += 0.05 * (1 - 0.82 * smooth(0.6, 1.1, moment) * (1 - smooth(3.7, 4.3, moment)));
  slowedTime.push(sum);
}

const sunset = 5.6;
const morningAgain = 8;
const filmEnd = 10.9;

function filmHour(film: number) {
  if (film < sunset) {
    const part = 0.12 * smooth(0, sunset, film) + 0.88 * clamp(film / sunset);
    return dayStart + dayLength * part;
  }
  if (film < morningAgain) return dayStart;
  return dayStart + (noon - dayStart) * (1 - (1 - clamp((film - morningAgain) / 2.7)) ** 2.4);
}

function filmStep(seconds: number, film: number): Step {
  if (seconds < 1) return 'scan';
  if (film < sunset) return 'sun';
  return film < morningAgain ? 'panels' : 'wiring';
}

export function filmAt(seconds: number) {
  const place = clamp(seconds * 20, 0, 399);
  const index = Math.floor(place);
  const film = mix(slowedTime[index] ?? 0, slowedTime[index + 1] ?? 0, place - index);
  const layers: RoofLayers = {
    scan: clamp((seconds - 0.15) / 1),
    energy: smooth(1.55, 2.3, film),
    panels: clamp((film - 5.7) / 2.4),
    cables: clamp((film - morningAgain) / 1.5),
  };
  return {
    film,
    hour: filmHour(film),
    step: filmStep(seconds, film),
    layers,
    collectsAllDay: film > sunset,
    over: film > filmEnd,
  };
}

/** The layers that a step shows, and how fast each one comes, in parts for each second. */
export function towards(layers: RoofLayers, step: Step, seconds: number): RoofLayers {
  const reached = steps.indexOf(step);
  const move = (value: number, on: boolean, speed: number) => {
    const left = (on ? 1 : 0) - value;
    return value + Math.sign(left) * Math.min(Math.abs(left), seconds * speed);
  };
  return {
    scan: move(layers.scan, true, 1),
    energy: move(layers.energy, reached >= 1, 1.4),
    panels: move(layers.panels, reached >= 2, 0.6),
    cables: move(layers.cables, reached >= 3, 0.8),
  };
}

/** A press on a step plays it from its start, also when it is already the open step. */
export function restart(layers: RoofLayers, step: Step): RoofLayers {
  const at = steps.indexOf(step);
  return {
    scan: at === 0 ? 0 : layers.scan,
    energy: at === 1 ? 0 : at === 2 ? 1 : layers.energy,
    panels: at <= 2 ? 0 : layers.panels,
    cables: 0,
  };
}

export function titleAt(mode: Mode, hour: number, film: number): Title {
  if (mode === 'opening') return 'start';
  if (mode === 'film' && film > morningAgain) return 'proposal';
  if (hour > 6.7 && hour < 10) return 'shade';
  return hour >= 10 && hour < 15.5 ? 'proposal' : 'start';
}
