import type { LabelParts } from './labels';
import type { ReadoutParts, ReadoutWords } from './readouts';
import type { Mode, Step, Title } from './story';

/** What the scene moves or writes on the page. */
export type HouseParts = ReadoutParts & {
  hero: HTMLElement;
  light: HTMLCanvasElement;
  drawing: HTMLCanvasElement;
  logo: SVGElement;
  start: HTMLElement;
  labels: LabelParts;
};

export type HouseWords = ReadoutWords & { loss: string };

/** What the page shows around the picture. */
export type HouseState = {
  mode: Mode;
  /** The logo is in its corner. */
  named: boolean;
  /** The title and the buttons are there. */
  shown: boolean;
  night: boolean;
  /** The arrow that starts the day. */
  canStart: boolean;
  step: Step;
  title: Title;
};

export type HouseMemory = { hour: number; step: Step };
