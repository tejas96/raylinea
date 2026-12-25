import { drawingOn, fitCanvas } from '../scene/dom';
import type { Form } from '../scene/files';
import { createLoop } from '../scene/loop';
import { clamp, type Point, smooth } from '../scene/maths';
import type { HouseMemory, HouseParts, HouseState, HouseWords } from './house-page';
import { createLabels } from './labels';
import { createLight } from './light';
import { loadDay, loadHouse, loadName } from './pictures';
import { createPower, createShade } from './power';
import { createReadouts } from './readouts';
import { createRoof } from './roof';
import { createRoofDrawing, type RoofLayers } from './roof-drawing';
import { lightValues, sunMoment } from './sky';
import {
  dayLength,
  dayStart,
  filmAt,
  type Mode,
  noon,
  restart,
  type Step,
  steps,
  type Title,
  titleAt,
  towards,
} from './story';
import { createSunPath, type Place, stageFor } from './sun-path';

type Options = {
  form: Form;
  locale: string;
  parts: HouseParts;
  words: HouseWords;
  calm: boolean;
  /** Where the visitor was before. Asked when the files are here, as a slow load can change it. */
  memory: () => HouseMemory | undefined;
  /** Ends the work when the page no longer needs the scene. */
  signal: AbortSignal;
  onState: (state: HouseState) => void;
  onBroken: (error: unknown) => void;
};

const finished: RoofLayers = { scan: 1, energy: 1, panels: 1, cables: 1 };
const nothing: RoofLayers = { scan: 0, energy: 0, panels: 0, cables: 0 };

export async function createResidential(options: Options) {
  const { form, locale, parts, words, calm, signal, onState, onBroken } = options;
  const [{ data, sky, shadePicture, casterPicture }, name] = await Promise.all([
    loadHouse(form),
    loadName(parts.logo),
  ]);
  if (signal.aborted) return;
  const roof = createRoof(form, data.width, data.height);
  const power = createPower(data);
  const shade = createShade(data);
  const path = createSunPath(form, data, sky);
  const kit = { form, data, roof, power, shade, shadePicture, casterPicture };
  const drawing = createRoofDrawing(kit);
  const labels = createLabels(form, data, roof, power, shade, parts.labels, words.loss);
  const readouts = createReadouts({ form, locale, path, power, parts, words });
  const pen = drawingOn(parts.drawing);
  const light = createLight(parts.light, data);
  signal.addEventListener('abort', light.dispose, { once: true });
  light.setSky(sky);
  light.setName(name);

  const day = loadDay(form, data, light, () => signal.aborted);
  let ready = false;
  day.all.then(() => {
    ready = true;
  }, onBroken);
  await day.first;
  if (calm || options.memory()) await day.all;
  if (signal.aborted) return;

  const memory = options.memory();
  const startsFree = calm || memory !== undefined;
  const firstMask = drawing.panelMask(startsFree ? 1 : 0);
  if (firstMask) light.setPanelMask(firstMask);

  let mode: Mode = startsFree ? 'free' : 'opening';
  let opening = startsFree ? 99 : 0;
  let filmSeconds = 0;
  let film = filmAt(0);
  let playing = false;
  let hour = memory?.hour ?? (startsFree ? noon : dayStart);
  let wanted = hour;
  let step: Step = memory?.step ?? 'wiring';
  let layers: RoofLayers = startsFree ? finished : nothing;
  let clock = 0;
  let title: Title = titleAt(mode, hour, film.film);
  let titleWait = 0;
  let sent = '';

  let stage = stageFor(form, data, 1, 1);
  let density = 1;
  let rise: Point = [0, 0];
  let logo: Place = { x: 0, y: 0, width: 0, height: 0 };
  let ripple: Point = [0, 0];

  function layOut() {
    const { clientWidth: width, clientHeight: height } = parts.hero;
    if (!width || !height) return;
    const origin = parts.hero.getBoundingClientRect();
    const mark = parts.logo.getBoundingClientRect();
    const start = parts.start.getBoundingClientRect();
    stage = stageFor(form, data, width, height);
    density = Math.min(devicePixelRatio, 1.75);
    fitCanvas(parts.light, width, height, density);
    const sharp = Math.min(devicePixelRatio, 2);
    fitCanvas(parts.drawing, width, height, sharp);
    pen.setTransform(sharp, 0, 0, sharp, 0, 0);
    light.resize(width, height);
    rise = path.riseFrom(stage);
    logo = {
      x: mark.left - origin.left,
      y: mark.top - origin.top,
      width: mark.width,
      height: mark.height,
    };
    ripple = [
      start.left - origin.left + start.width / 2,
      start.top - origin.top + start.height / 2,
    ];
  }

  function advanceOpening(seconds: number) {
    // The sun rises a little slower than the name flies.
    opening += seconds * (opening < 2.2 ? 0.75 : 1);
    if (opening <= 6 || !playing || !ready) return;
    mode = 'film';
    opening = 99;
  }

  function advanceFilm(seconds: number) {
    filmSeconds += seconds;
    film = filmAt(filmSeconds);
    ({ hour, step, layers } = film);
    wanted = hour;
    if (!film.over) return;
    mode = 'free';
    parts.hint.style.opacity = '1';
  }

  function advance(seconds: number) {
    if (mode === 'opening') advanceOpening(seconds);
    else if (mode === 'film') advanceFilm(seconds);
    else {
      hour = calm ? wanted : hour + (wanted - hour) * Math.min(1, seconds * 8);
      layers = towards(layers, step, calm ? 99 : seconds);
    }
  }

  function tellState(night: boolean, seconds: number) {
    const next = titleAt(mode, hour, film.film);
    // A short wait stops the title from flickering in a fast pull.
    titleWait = next === title ? 0 : titleWait + seconds;
    if (titleWait > 0.18) title = next;
    const state: HouseState = {
      mode,
      named: opening >= 5.5,
      shown: opening > 5.4,
      night,
      canStart: ready && mode === 'opening' && opening > 6.1,
      step,
      title,
    };
    const key = JSON.stringify(state);
    if (key === sent) return;
    sent = key;
    onState(state);
  }

  function shadeShown() {
    const strength = shade.strength(hour);
    if (mode === 'free') {
      return { strength: step === 'scan' ? 0 : strength * 0.92, run: 1, casters: 0 };
    }
    const show = smooth(0.95, 1.15, filmSeconds) * (1 - smooth(1.6, 2.1, film.film));
    return {
      strength: strength * show,
      run: clamp((filmSeconds - 1) / 1.1),
      casters: smooth(0.9, 1.4, filmSeconds) * (1 - smooth(1.55, 1.95, film.film)),
    };
  }

  function drawRoof(moment: ReturnType<typeof sunMoment>, seconds: number) {
    pen.clearRect(0, 0, stage.width, stage.height);
    if (mode === 'opening') return;
    const collected = mode === 'free' || film.collectsAllDay ? power.wholeDay : (hour - 5.5) * 2;
    const { daylight } = moment;
    pen.save();
    pen.translate(stage.x, stage.y);
    pen.scale(stage.scale, stage.scale);
    const now = { layers, hour, daylight, time: clock, collected, shade: shadeShown() };
    drawing.draw(pen, now, seconds);
    pen.restore();
  }

  function draw(elapsed: number) {
    const seconds = calm ? 0 : elapsed;
    clock += seconds;
    advance(elapsed);
    const moment = sunMoment({ stage, path, logo, rise, mode, opening, hour, filmSeconds });
    tellState(moment.daylight < 0.45, elapsed);
    const mask = drawing.panelMask(layers.panels);
    if (mask) light.setPanelMask(mask);
    const place = { stage, ripple, density, form, clock, hour, panels: layers.panels };
    light.draw(lightValues(data, moment, place));
    drawRoof(moment, seconds);
    labels.draw(pen, {
      stage,
      hour,
      time: clock,
      seconds: elapsed,
      film: mode === 'film' ? { seconds: filmSeconds, film: film.film } : undefined,
      showsLoss: mode === 'free' && steps.indexOf(step) >= 2 && layers.panels >= 1,
    });
    if (mode !== 'opening') {
      const strength = mode === 'film' ? smooth(0.1, 1.2, filmSeconds) : 1;
      readouts.drawPath(pen, stage, moment.sun, moment.daylight, strength);
    }
    readouts.placeSun(stage, moment.sun, hour, mode !== 'opening');
    readouts.showNumbers(hour, layers, clamp(moment.edge * 1.2), drawing.landed(layers.panels));
  }

  const loop = createLoop(parts.hero, (seconds) => {
    try {
      draw(seconds);
    } catch (error) {
      loop.run(false);
      onBroken(error);
    }
  });
  const sizes = new ResizeObserver(layOut);
  sizes.observe(parts.hero);
  function stop() {
    loop.dispose();
    sizes.disconnect();
  }
  signal.addEventListener('abort', stop, { once: true });
  layOut();
  // The page learns what to show at once, also when another scene covers this one.
  draw(0);
  if (startsFree) parts.hint.style.opacity = '1';

  return {
    run: loop.run,
    /** Starts the day. The opening always plays to its end first, at its own speed. */
    play() {
      playing = true;
    },
    choose(next: Step) {
      mode = 'free';
      step = next;
      layers = restart(layers, next);
      if (wanted < 8 || wanted > 16.5) wanted = noon;
    },
    /** The visitor takes the sun: the finished roof shows at once. */
    hold() {
      layers = finished;
      step = 'wiring';
      parts.hint.style.opacity = '0';
    },
    moveTo(x: number) {
      wanted = path.hourAt(x, stage.width);
    },
    moveBy(hours: number) {
      wanted = clamp(wanted + hours, dayStart, dayStart + dayLength);
      parts.hint.style.opacity = '0';
    },
    memory: (): HouseMemory | undefined => (mode === 'opening' ? undefined : { hour, step }),
  };
}
export type Residential = NonNullable<Awaited<ReturnType<typeof createResidential>>>;
